import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const TIMESTAMP_TOLERANCE_SECONDS = 300;

function decodeSecret(secret: string): Uint8Array {
  if (secret.startsWith("whsec_")) {
    const b64 = secret.slice(6);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  return new TextEncoder().encode(secret);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyStandardWebhook(
  rawBody: string,
  headers: Headers,
  secret: string,
): Promise<boolean> {
  const webhookId = headers.get("webhook-id");
  const webhookTimestamp = headers.get("webhook-timestamp");
  const webhookSignature = headers.get("webhook-signature");
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) return false;

  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts)) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > TIMESTAMP_TOLERANCE_SECONDS) return false;

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    decodeSecret(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signedContent),
  );
  const sigBytes = new Uint8Array(sigBuffer);
  let bin = "";
  for (let i = 0; i < sigBytes.length; i++) bin += String.fromCharCode(sigBytes[i]);
  const expectedB64 = btoa(bin);

  const signatures = webhookSignature.split(" ");
  for (const entry of signatures) {
    const [version, value] = entry.split(",");
    if (version === "v1" && value && timingSafeEqual(value, expectedB64)) {
      return true;
    }
  }
  return false;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("POLAR_WEBHOOK_SECRET") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!webhookSecret || !supabaseUrl || !supabaseServiceKey) {
    return jsonResponse({ error: "Webhook environment not configured" }, 503);
  }

  const rawBody = await req.text();
  const valid = await verifyStandardWebhook(rawBody, req.headers, webhookSecret);
  if (!valid) {
    return jsonResponse({ error: "Invalid webhook signature" }, 401);
  }

  let payload: { type?: string; data?: Record<string, unknown> };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const eventType = payload?.type;
  const data = (payload?.data ?? {}) as Record<string, unknown>;
  const isPaidOrder = eventType === "order.paid";
  const isSucceededCheckout = eventType === "checkout.updated" && data.status === "succeeded";

  if (!isPaidOrder && !isSucceededCheckout) {
    return jsonResponse({ received: true, ignored: eventType }, 200);
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const metadata = (data.metadata ?? {}) as Record<string, unknown>;
    let userId =
      typeof metadata.supabase_user_id === "string" && metadata.supabase_user_id.trim()
        ? metadata.supabase_user_id.trim()
        : null;

    const customerObj = (data.customer ?? {}) as Record<string, unknown>;
    const userObj = (data.user ?? {}) as Record<string, unknown>;
    const rawEmail = customerObj.email ?? data.customer_email ?? userObj.email ?? null;
    const email = typeof rawEmail === "string" && rawEmail.trim() ? rawEmail.trim().toLowerCase() : null;

    if (!userId && email) {
      const { data: usersPage, error: listUsersError } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listUsersError) {
        console.error("Supabase listUsers failed:", JSON.stringify(listUsersError));
      } else {
        const matched = usersPage?.users?.find((u) => (u.email ?? "").toLowerCase() === email);
        if (matched?.id) userId = matched.id;
      }
    }

    if (!userId) {
      console.error("polar-webhook missing userId:", JSON.stringify({ eventType, email, metadata }));
      return jsonResponse({ error: "User identifier not found in webhook payload" }, 400);
    }

    const rawAmount = Number(data.total_amount ?? data.net_amount ?? data.amount ?? 0);
    const paidUsd = Number.isFinite(rawAmount) ? Math.round(rawAmount) / 100 : 0;
    const nowIso = new Date().toISOString();
    const orderId = String(data.id ?? "");

    const updatePayload = {
      is_premium: true,
      premium_purchased_at: nowIso,
      polar_order_id: orderId,
      premium_paid_usd: paidUsd,
    };

    const { data: updatedRows, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update(updatePayload)
      .eq("id", userId)
      .select("id");

    if (updateError) {
      console.error("Supabase update failed:", JSON.stringify(updateError));
      return jsonResponse(
        { error: "Supabase update failed", details: updateError },
        500,
      );
    }

    if (!updatedRows || updatedRows.length === 0) {
      const { error: upsertError } = await supabaseAdmin
        .from("profiles")
        .upsert({ id: userId, ...updatePayload }, { onConflict: "id" });

      if (upsertError) {
        console.error("Supabase update failed:", JSON.stringify(upsertError));
        return jsonResponse(
          { error: "Supabase update failed", details: upsertError },
          500,
        );
      }
    }

    return jsonResponse({ received: true, userId, orderId, paidUsd }, 200);
  } catch (err) {
    console.error("Supabase update failed:", JSON.stringify(err));
    return jsonResponse(
      {
        error: "Unexpected webhook processing error",
        details: err instanceof Error ? err.message : String(err),
      },
      500,
    );
  }
});
