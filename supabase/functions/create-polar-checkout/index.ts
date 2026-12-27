import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const POLAR_DISCOUNT_IDS: Record<number, string> = {
  1: "767d67de-cbf2-48a4-a294-98eaaf482fd2",
  2: "96cbfa21-1cb0-4f69-8146-1905c3fef61c",
  3: "44bda030-1cdc-4688-aaeb-94d761580feb",
  4: "971b8fd9-49ac-4396-b44c-db8c40ac5fd6",
  5: "d19f8b52-704d-44b8-af7c-31e5f220be70",
};
const SUCCESS_URL = "https://brotowali-the-last-boss.btlbt.workers.dev/app/index.html?checkout=success";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Missing Authorization bearer token" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const polarAccessToken = Deno.env.get("POLAR_ACCESS_TOKEN") ?? "";
    const polarProductId = Deno.env.get("POLAR_PRODUCT_ID") ?? "";

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey || !polarAccessToken || !polarProductId) {
      return jsonResponse({ error: "Payment server environment is not configured" }, 503);
    }

    const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await supabaseUserClient.auth.getUser();
    const user = userData?.user;
    if (userError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const reqBody = await req.json().catch(() => ({})) as Record<string, unknown>;

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.warn("profiles lookup warning (using request body fallback):", profileError);
    }

    if (profile?.is_premium === true) {
      return jsonResponse({ error: "Lifetime Premium is already active on this account" }, 409);
    }

    const dbWs = Number(profile?.best_weekly_ws);
    const bodyWs = Number(reqBody?.win_streak ?? reqBody?.best_weekly_ws);
    const rawWs = Number.isFinite(dbWs) && dbWs > 0 ? dbWs : (Number.isFinite(bodyWs) ? bodyWs : 0);
    const effectiveWs = Math.min(Math.max(Math.floor(Number(rawWs) || 0), 0), 5);

    const checkoutPayload: Record<string, unknown> = {
      products: [polarProductId],
      success_url: SUCCESS_URL,
      metadata: {
        supabase_user_id: user.id,
        win_streak: String(effectiveWs),
      },
    };
    if (effectiveWs >= 1 && POLAR_DISCOUNT_IDS[effectiveWs]) {
      checkoutPayload.discount_id = POLAR_DISCOUNT_IDS[effectiveWs];
    }
    if (user.email) {
      checkoutPayload.customer_email = user.email;
    }

    const polarRes = await fetch("https://api.polar.sh/v1/checkouts/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(checkoutPayload),
    });

    if (!polarRes.ok) {
      const errText = await polarRes.text().catch(() => "");
      console.error("Polar checkout error:", polarRes.status, errText);
      return jsonResponse(
        {
          error: "Failed to create Polar checkout session",
          polarStatus: polarRes.status,
          details: errText,
        },
        502,
      );
    }

    const checkoutData = await polarRes.json().catch(() => null);
    if (!checkoutData?.url) {
      console.error("Polar checkout missing url:", checkoutData);
      return jsonResponse({ error: "Polar checkout response missing url" }, 502);
    }

    return jsonResponse({ url: checkoutData.url });
  } catch (error) {
    console.error("create-polar-checkout error:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
