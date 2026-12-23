import { createClient } from "npm:@supabase/supabase-js@2";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";
const GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const GCAL_SCOPES = "openid email profile https://www.googleapis.com/auth/calendar";

const ALLOWED_PROXY_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const STATE_TTL_MS = 10 * 60 * 1000;
const REFRESH_BUFFER_MS = 60 * 1000;

const enc = new TextEncoder();
const dec = new TextDecoder();

function parseList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeOrigin(raw: string): string {
  return raw.replace(/\/+$/, "");
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(str: string): Uint8Array {
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", enc.encode(text)),
  );
  return Array.from(digest)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Base64Url(text: string): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", enc.encode(text)),
  );
  return bytesToBase64Url(digest);
}

async function getTokenCryptoKey(rawBase64: string): Promise<CryptoKey> {
  const raw = base64ToBytes(rawBase64.trim());
  if (raw.length !== 32) {
    throw new Error("GOOGLE_CALENDAR_TOKEN_KEY harus berupa Base64 32-byte.");
  }
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptSecret(plain: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plain)),
  );
  return `v1:${bytesToBase64(iv)}:${bytesToBase64(cipher)}`;
}

async function decryptSecret(encoded: string, key: CryptoKey): Promise<string> {
  const parts = encoded.split(":");
  if (parts.length !== 3 || parts[0] !== "v1") {
    throw new Error("Format token terenkripsi tidak dikenali.");
  }
  const iv = base64ToBytes(parts[1]);
  const cipher = base64ToBytes(parts[2]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipher,
  );
  return dec.decode(plain);
}

function buildCorsHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: HeadersInit,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function sanitizeReturnTo(
  raw: unknown,
  allowedOrigins: Set<string>,
): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (allowedOrigins.has(normalizeOrigin(parsed.origin))) {
      return parsed.toString();
    }
  } catch {
    // Abaikan URL tidak valid
  }
  return null;
}

async function fetchGoogleUserEmail(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.email === "string" ? data.email : null;
  } catch {
    return null;
  }
}

async function isUserPremium(
  admin: ReturnType<typeof createClient>,
  userId: string,
): Promise<boolean> {
  const { data: profile, error } = await admin
    .from("profiles")
    .select("is_premium")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.warn("profiles is_premium lookup error:", error);
    return false;
  }
  return profile?.is_premium === true;
}

Deno.serve(async (req: Request) => {
  const rawOrigin = req.headers.get("origin");
  const normalizedOrigin = rawOrigin ? normalizeOrigin(rawOrigin) : null;
  const allowedOrigins = new Set(
    parseList(Deno.env.get("GOOGLE_CALENDAR_ALLOWED_ORIGINS")).map(normalizeOrigin),
  );
  const originAllowed = !normalizedOrigin || allowedOrigins.has(normalizedOrigin);
  const corsHeaders = buildCorsHeaders(
    normalizedOrigin && originAllowed ? rawOrigin : null,
  );

  if (req.method === "OPTIONS") {
    if (!originAllowed) {
      return jsonResponse({ error: "origin_not_allowed" }, 403, { Vary: "Origin" });
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (!originAllowed) {
    return jsonResponse({ error: "origin_not_allowed" }, 403, { Vary: "Origin" });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405, corsHeaders);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const googleClientId = Deno.env.get("GOOGLE_CLIENT_ID") ?? "";
  const googleClientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "";
  const tokenKeyBase64 = Deno.env.get("GOOGLE_CALENDAR_TOKEN_KEY") ?? "";
  const allowedRedirectUris = new Set(
    parseList(Deno.env.get("GOOGLE_CALENDAR_ALLOWED_REDIRECT_URIS")),
  );

  if (
    !supabaseUrl ||
    !serviceRoleKey ||
    !googleClientId ||
    !googleClientSecret ||
    !tokenKeyBase64 ||
    allowedRedirectUris.size === 0
  ) {
    return jsonResponse({ error: "server_misconfigured" }, 500, corsHeaders);
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const jwtMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const jwt = jwtMatch ? jwtMatch[1].trim() : "";
  if (!jwt) {
    return jsonResponse({ error: "unauthorized" }, 401, corsHeaders);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
  if (userErr || !userData?.user) {
    return jsonResponse({ error: "unauthorized" }, 401, corsHeaders);
  }
  const userId = userData.user.id;

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400, corsHeaders);
  }

  const action = typeof payload.action === "string" ? payload.action : "";

  try {
    // 1. STATUS
    if (action === "status") {
      if (!(await isUserPremium(admin, userId))) {
        return jsonResponse(
          { connected: false, reconnect_required: false, premium_required: true },
          200,
          corsHeaders,
        );
      }

      const { data: row, error } = await admin
        .from("google_calendar_connections")
        .select("google_email, calendar_id, scope, connected_at, updated_at, last_error")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        return jsonResponse({ error: "db_error" }, 500, corsHeaders);
      }
      if (!row) {
        return jsonResponse({ connected: false, reconnect_required: false }, 200, corsHeaders);
      }
      const reconnectRequired = row.last_error === "invalid_grant";
      return jsonResponse(
        {
          connected: !reconnectRequired,
          reconnect_required: reconnectRequired,
          google_email: row.google_email,
          calendar_id: row.calendar_id,
          scope: row.scope,
          connected_at: row.connected_at,
          updated_at: row.updated_at,
          last_error: row.last_error,
        },
        200,
        corsHeaders,
      );
    }

    // 2. START OAUTH
    if (action === "start") {
      if (!(await isUserPremium(admin, userId))) {
        return jsonResponse({ error: "premium_required" }, 403, corsHeaders);
      }

      const redirectUri = typeof payload.redirect_uri === "string"
        ? payload.redirect_uri.trim()
        : "";
      if (!allowedRedirectUris.has(redirectUri)) {
        return jsonResponse({ error: "redirect_uri_not_allowed" }, 400, corsHeaders);
      }

      const returnTo = sanitizeReturnTo(payload.return_to, allowedOrigins);
      const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
      const codeVerifier = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
      const codeChallenge = await sha256Base64Url(codeVerifier);
      const stateHash = await sha256Hex(state);
      const expiresAt = new Date(Date.now() + STATE_TTL_MS).toISOString();

      const { error: insertErr } = await admin
        .from("google_calendar_oauth_states")
        .insert({
          state_hash: stateHash,
          user_id: userId,
          redirect_uri: redirectUri,
          code_verifier: codeVerifier,
          return_to: returnTo,
          expires_at: expiresAt,
        });

      if (insertErr) {
        return jsonResponse({ error: "state_save_failed" }, 500, corsHeaders);
      }

      const authUrl = new URL(GOOGLE_AUTH_URL);
      authUrl.searchParams.set("client_id", googleClientId);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", GCAL_SCOPES);
      authUrl.searchParams.set("access_type", "offline");
      authUrl.searchParams.set("prompt", "consent");
      authUrl.searchParams.set("include_granted_scopes", "true");
      authUrl.searchParams.set("state", state);
      authUrl.searchParams.set("code_challenge", codeChallenge);
      authUrl.searchParams.set("code_challenge_method", "S256");

      return jsonResponse({ auth_url: authUrl.toString() }, 200, corsHeaders);
    }

    // 3. EXCHANGE CODE
    if (action === "exchange") {
      if (!(await isUserPremium(admin, userId))) {
        return jsonResponse({ error: "premium_required" }, 403, corsHeaders);
      }

      const code = typeof payload.code === "string" ? payload.code.trim() : "";
      const state = typeof payload.state === "string" ? payload.state.trim() : "";
      if (!code || !state) {
        return jsonResponse({ error: "missing_code_or_state" }, 400, corsHeaders);
      }

      const stateHash = await sha256Hex(state);
      const nowIso = new Date().toISOString();

      // Atomic claim: hanya bisa dipakai 1 kali oleh user pemiliknya sebelum kedaluwarsa
      const { data: stateRow, error: stateErr } = await admin
        .from("google_calendar_oauth_states")
        .update({ used_at: nowIso })
        .eq("state_hash", stateHash)
        .eq("user_id", userId)
        .is("used_at", null)
        .gt("expires_at", nowIso)
        .select("redirect_uri, code_verifier, return_to")
        .maybeSingle();

      if (stateErr || !stateRow) {
        return jsonResponse({ error: "invalid_or_expired_state" }, 400, corsHeaders);
      }

      const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: googleClientId,
          client_secret: googleClientSecret,
          code,
          code_verifier: stateRow.code_verifier,
          redirect_uri: stateRow.redirect_uri,
          grant_type: "authorization_code",
        }),
      });

      const tokenJson = await tokenRes.json().catch(() => ({})) as Record<string, unknown>;
      if (!tokenRes.ok || typeof tokenJson.access_token !== "string") {
        return jsonResponse(
          {
            error: "token_exchange_failed",
            detail: typeof tokenJson.error === "string" ? tokenJson.error : "google_error",
          },
          400,
          corsHeaders,
        );
      }

      const cryptoKey = await getTokenCryptoKey(tokenKeyBase64);
      const { data: existing } = await admin
        .from("google_calendar_connections")
        .select("refresh_token_encrypted, google_email, calendar_id")
        .eq("user_id", userId)
        .maybeSingle();

      let refreshTokenEncrypted: string | null = null;
      if (typeof tokenJson.refresh_token === "string" && tokenJson.refresh_token.length > 0) {
        refreshTokenEncrypted = await encryptSecret(tokenJson.refresh_token, cryptoKey);
      } else if (existing?.refresh_token_encrypted) {
        refreshTokenEncrypted = existing.refresh_token_encrypted;
      }

      if (!refreshTokenEncrypted) {
        return jsonResponse({ error: "missing_refresh_token" }, 400, corsHeaders);
      }

      const accessToken = tokenJson.access_token;
      const accessTokenEncrypted = await encryptSecret(accessToken, cryptoKey);
      const expiresInSec = typeof tokenJson.expires_in === "number" ? tokenJson.expires_in : 3600;
      const accessTokenExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
      const googleEmail = await fetchGoogleUserEmail(accessToken);
      const calendarId =
        existing && googleEmail && existing.google_email === googleEmail
          ? existing.calendar_id
          : "primary";
      const scope = typeof tokenJson.scope === "string" ? tokenJson.scope : GCAL_SCOPES;

      const { error: upsertErr } = await admin
        .from("google_calendar_connections")
        .upsert(
          {
            user_id: userId,
            google_email: googleEmail,
            calendar_id: calendarId,
            refresh_token_encrypted: refreshTokenEncrypted,
            access_token_encrypted: accessTokenEncrypted,
            access_token_expires_at: accessTokenExpiresAt,
            scope,
            connected_at: nowIso,
            updated_at: nowIso,
            last_error: null,
          },
          { onConflict: "user_id" },
        );

      if (upsertErr) {
        return jsonResponse({ error: "db_save_failed" }, 500, corsHeaders);
      }

      // Bersihkan state lama milik user ini (best-effort)
      await admin
        .from("google_calendar_oauth_states")
        .delete()
        .eq("user_id", userId)
        .lt("expires_at", nowIso);

      return jsonResponse(
        {
          connected: true,
          google_email: googleEmail,
          calendar_id: calendarId,
          scope,
          return_to: stateRow.return_to,
        },
        200,
        corsHeaders,
      );
    }

    // 4. PROXY GOOGLE CALENDAR API
    if (action === "proxy") {
      if (!(await isUserPremium(admin, userId))) {
        return jsonResponse({ error: "premium_required" }, 403, corsHeaders);
      }

      const method = (typeof payload.method === "string" ? payload.method : "GET").toUpperCase();
      if (!ALLOWED_PROXY_METHODS.has(method)) {
        return jsonResponse({ error: "method_not_allowed" }, 400, corsHeaders);
      }

      const rawPath = typeof payload.path === "string" ? payload.path.trim() : "";
      if (
        !rawPath.startsWith("/") ||
        rawPath.startsWith("//") ||
        rawPath.includes("://") ||
        rawPath.includes("\\") ||
        rawPath.includes("..")
      ) {
        return jsonResponse({ error: "invalid_path" }, 400, corsHeaders);
      }

      const targetUrl = new URL(`/calendar/v3${rawPath}`, "https://www.googleapis.com");
      if (targetUrl.origin !== "https://www.googleapis.com") {
        return jsonResponse({ error: "invalid_path" }, 400, corsHeaders);
      }

      const relPath = targetUrl.pathname.replace(/^\/calendar\/v3/, "");
      const isCreateCalendarPath = relPath === "/calendars" && method === "POST";
      const isEventsPath = /^\/calendars\/[^/]+\/events(\/[^/]+)?$/.test(relPath);
      const isCalendarListPath = relPath === "/users/me/calendarList" && method === "GET";
      if (!isCreateCalendarPath && !isEventsPath && !isCalendarListPath) {
        return jsonResponse({ error: "path_not_allowed" }, 403, corsHeaders);
      }

      if (payload.query && typeof payload.query === "object" && !Array.isArray(payload.query)) {
        for (const [k, v] of Object.entries(payload.query as Record<string, unknown>)) {
          if (v !== undefined && v !== null) {
            targetUrl.searchParams.set(k, String(v));
          }
        }
      }

      const { data: conn, error: connErr } = await admin
        .from("google_calendar_connections")
        .select("refresh_token_encrypted, access_token_encrypted, access_token_expires_at")
        .eq("user_id", userId)
        .maybeSingle();

      if (connErr || !conn) {
        return jsonResponse({ error: "not_connected" }, 401, corsHeaders);
      }

      const cryptoKey = await getTokenCryptoKey(tokenKeyBase64);

      const getAccessToken = async (
        forceRefresh: boolean,
      ): Promise<{ token?: string; error?: string; detail?: string }> => {
        const expMs = conn.access_token_expires_at
          ? Date.parse(conn.access_token_expires_at)
          : 0;
        if (
          !forceRefresh &&
          conn.access_token_encrypted &&
          expMs - Date.now() > REFRESH_BUFFER_MS
        ) {
          return { token: await decryptSecret(conn.access_token_encrypted, cryptoKey) };
        }

        const refreshToken = await decryptSecret(conn.refresh_token_encrypted, cryptoKey);
        const res = await fetch(GOOGLE_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: googleClientId,
            client_secret: googleClientSecret,
            refresh_token: refreshToken,
            grant_type: "refresh_token",
          }),
        });

        const data = await res.json().catch(() => ({})) as Record<string, unknown>;
        if (!res.ok || typeof data.access_token !== "string") {
          const errCode = typeof data.error === "string" ? data.error : "refresh_failed";
          await admin
            .from("google_calendar_connections")
            .update({ last_error: errCode, updated_at: new Date().toISOString() })
            .eq("user_id", userId);
          return {
            error: errCode === "invalid_grant" ? "reconnect_required" : "token_refresh_failed",
            detail: errCode,
          };
        }

        const newAccessEncrypted = await encryptSecret(data.access_token, cryptoKey);
        const expiresInSec = typeof data.expires_in === "number" ? data.expires_in : 3600;
        const newExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
        const updates: Record<string, unknown> = {
          access_token_encrypted: newAccessEncrypted,
          access_token_expires_at: newExpiresAt,
          updated_at: new Date().toISOString(),
          last_error: null,
        };
        if (typeof data.refresh_token === "string" && data.refresh_token.length > 0) {
          updates.refresh_token_encrypted = await encryptSecret(data.refresh_token, cryptoKey);
        }

        await admin
          .from("google_calendar_connections")
          .update(updates)
          .eq("user_id", userId);

        return { token: data.access_token };
      };

      let tokenResult = await getAccessToken(false);
      if (tokenResult.error || !tokenResult.token) {
        return jsonResponse(
          { error: tokenResult.error ?? "token_refresh_failed", code: tokenResult.detail },
          401,
          corsHeaders,
        );
      }

      const sendToGoogle = (accessToken: string) => {
        const headers: Record<string, string> = {
          Authorization: `Bearer ${accessToken}`,
        };
        const init: RequestInit = { method, headers };
        if (
          (method === "POST" || method === "PUT" || method === "PATCH") &&
          payload.body !== undefined &&
          payload.body !== null
        ) {
          headers["Content-Type"] = "application/json";
          init.body = JSON.stringify(payload.body);
        }
        return fetch(targetUrl.toString(), init);
      };

      let googleRes = await sendToGoogle(tokenResult.token);
      if (googleRes.status === 401) {
        tokenResult = await getAccessToken(true);
        if (tokenResult.error || !tokenResult.token) {
          return jsonResponse(
            { error: tokenResult.error ?? "token_refresh_failed", code: tokenResult.detail },
            401,
            corsHeaders,
          );
        }
        googleRes = await sendToGoogle(tokenResult.token);
      }

      if (googleRes.status === 204) {
        return new Response(null, { status: 204, headers: corsHeaders });
      }

      const text = await googleRes.text();
      return new Response(text, {
        status: googleRes.status,
        headers: {
          ...corsHeaders,
          "Content-Type": googleRes.headers.get("content-type") ?? "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    // 5. DISCONNECT
    if (action === "disconnect") {
      const { data: conn } = await admin
        .from("google_calendar_connections")
        .select("refresh_token_encrypted")
        .eq("user_id", userId)
        .maybeSingle();

      if (conn?.refresh_token_encrypted) {
        try {
          const cryptoKey = await getTokenCryptoKey(tokenKeyBase64);
          const refreshToken = await decryptSecret(conn.refresh_token_encrypted, cryptoKey);
          await fetch(GOOGLE_REVOKE_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ token: refreshToken }),
          });
        } catch {
          // Lanjut hapus dari DB meski revoke gagal
        }
      }

      await admin.from("google_calendar_connections").delete().eq("user_id", userId);
      await admin.from("google_calendar_oauth_states").delete().eq("user_id", userId);
      return jsonResponse({ connected: false }, 200, corsHeaders);
    }

    return jsonResponse({ error: "unknown_action" }, 400, corsHeaders);
  } catch (err) {
    console.error("google-calendar function error:", err);
    return jsonResponse({ error: "internal_error" }, 500, corsHeaders);
  }
});