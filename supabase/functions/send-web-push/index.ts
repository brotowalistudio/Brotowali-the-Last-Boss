import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST" && req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
  const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
  const vapidSubject = Deno.env.get("VAPID_SUBJECT") ?? "mailto:btlb.support@gmail.com";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!vapidPublicKey || !vapidPrivateKey || !supabaseUrl || !supabaseServiceKey) {
    return jsonResponse({ error: "Web Push environment variables are not configured" }, 503);
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const nowIso = new Date().toISOString();
  const { data: reminders, error: remError } = await supabaseAdmin
    .from("web_push_reminders")
    .select("id, user_id, item_id, title, body, fire_at")
    .eq("sent", false)
    .lte("fire_at", nowIso)
    .order("fire_at", { ascending: true })
    .limit(100);

  if (remError) {
    console.error("send-web-push query reminders failed:", remError);
    return jsonResponse({ error: "Failed to fetch due reminders", details: remError.message }, 500);
  }

  if (!reminders || reminders.length === 0) {
    return jsonResponse({ processed: 0, sent: 0, removedSubscriptions: 0 }, 200);
  }

  const userIds = [...new Set(reminders.map((r) => r.user_id))];
  const { data: subscriptions, error: subError } = await supabaseAdmin
    .from("web_push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", userIds);

  if (subError) {
    console.error("send-web-push query subscriptions failed:", subError);
    return jsonResponse({ error: "Failed to fetch push subscriptions", details: subError.message }, 500);
  }

  const subsByUser = new Map<string, typeof subscriptions>();
  for (const sub of subscriptions ?? []) {
    const list = subsByUser.get(sub.user_id) ?? [];
    list.push(sub);
    subsByUser.set(sub.user_id, list);
  }

  let sentCount = 0;
  let removedCount = 0;
  const processedIds: string[] = [];

  for (const rem of reminders) {
    const userSubs = subsByUser.get(rem.user_id) ?? [];
    const payload = JSON.stringify({
      title: rem.title || "BTLB",
      body: rem.body || "",
      tag: `btlb-rem-${rem.item_id}`,
      url: "./",
    });

    for (const sub of userSubs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
        );
        sentCount++;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          const { error: delErr } = await supabaseAdmin
            .from("web_push_subscriptions")
            .delete()
            .eq("id", sub.id);
          if (!delErr) removedCount++;
        } else {
          console.error("send-web-push delivery error:", sub.endpoint, err);
        }
      }
    }

    processedIds.push(rem.id);
  }

  if (processedIds.length > 0) {
    const { error: markErr } = await supabaseAdmin
      .from("web_push_reminders")
      .update({ sent: true })
      .in("id", processedIds);
    if (markErr) {
      console.error("send-web-push mark sent failed:", markErr);
      return jsonResponse({ error: "Failed to mark reminders as sent", details: markErr.message }, 500);
    }
  }

  return jsonResponse({
    processed: processedIds.length,
    sent: sentCount,
    removedSubscriptions: removedCount,
  }, 200);
});
