import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BASE_PRICE_CENTS = 300;
const DISCOUNT_PER_STREAK_PCT = 10;
const MAX_DISCOUNT_PCT = 50;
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

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.warn("profiles lookup warning (using fallback winStreak=0):", profileError);
    }

    if (profile?.is_premium === true) {
      return jsonResponse({ error: "Lifetime Premium is already active on this account" }, 409);
    }

    const winStreak = Math.max(
      0,
      Math.floor(Number(profile?.best_weekly_ws ?? profile?.win_streak ?? 0) || 0),
    );
    const discountPct = Math.min(winStreak * DISCOUNT_PER_STREAK_PCT, MAX_DISCOUNT_PCT);
    const finalAmountCents = Math.max(
      150,
      Math.round((BASE_PRICE_CENTS * (100 - discountPct)) / 100),
    );

    const polarBaseUrl =
      Deno.env.get("POLAR_ENV") === "sandbox"
        ? "https://sandbox-api.polar.sh/v1/checkouts/"
        : "https://api.polar.sh/v1/checkouts/";

    const checkoutPayload: Record<string, unknown> = {
      products: [polarProductId],
      success_url: SUCCESS_URL,
      metadata: {
        supabase_user_id: user.id,
        win_streak: String(winStreak),
      },
    };
    if (discountPct > 0) {
      checkoutPayload.amount = finalAmountCents;
    }
    if (user.email) {
      checkoutPayload.customer_email = user.email;
    }

    const polarRes = await fetch(polarBaseUrl, {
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
