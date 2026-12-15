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

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const webhookSecret = Deno.env.get("POLAR_WEBHOOK_SECRET") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!webhookSecret || !supabaseUrl || !supabaseServiceKey) {
    return new Response("Webhook environment not configured", { status: 503 });
  }

  const rawBody = await req.text();
  const valid = await verifyStandardWebhook(rawBody, req.headers, webhookSecret);
  if (!valid) {
    return new Response("Invalid webhook signature", { status: 401 });
  }

  let payload: { type?: string; data?: Record<string, unknown> };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON payload", { status: 400 });
  }

  const eventType = payload?.type;
  const data = (payload?.data ?? {}) as Record<string, unknown>;
  const isPaidOrder = eventType === "order.paid";
  const isSucceededCheckout = eventType === "checkout.updated" && data.status === "succeeded";

  if (!isPaidOrder && !isSucceededCheckout) {
    return new Response(JSON.stringify({ received: true, ignored: eventType }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  const metadata = (data.metadata ?? {}) as Record<string, unknown>;
  let supabaseUserId =
    typeof metadata.supabase_user_id === "string" && metadata.supabase_user_id.trim()
      ? metadata.supabase_user_id.trim()
      : null;

  if (!supabaseUserId && typeof data.customer_email === "string" && data.customer_email.trim()) {
    const email = data.customer_email.trim().toLowerCase();
    const { data: usersPage } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const matched = usersPage?.users?.find((u) => (u.email ?? "").toLowerCase() === email);
    if (matched?.id) supabaseUserId = matched.id;
  }

  if (!supabaseUserId) {
    return new Response("User identifier not found in webhook payload", { status: 400 });
  }

  const polarOrderId =
    typeof data.order_id === "string" && data.order_id
      ? data.order_id
      : typeof data.id === "string" && data.id
        ? data.id
        : null;

  const amountCents = Number(data.total_amount ?? data.amount ?? 0);
  const premiumPaidUsd =
    Number.isFinite(amountCents) && amountCents > 0 ? Math.round(amountCents) / 100 : null;

  const nowIso = new Date().toISOString();
  const { error: updateError } = await supabaseAdmin
    .from("profiles")
    .update({
      is_premium: true,
      premium_purchased_at: nowIso,
      polar_order_id: polarOrderId,
      ...(premiumPaidUsd !== null ? { premium_paid_usd: premiumPaidUsd } : {}),
      updated_at: nowIso,
    })
    .eq("id", supabaseUserId);

  if (updateError) {
    console.error("polar-webhook profile update failed:", updateError);
    return new Response("Failed to update profile", { status: 500 });
  }

  return new Response(JSON.stringify({ received: true, userId: supabaseUserId }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
