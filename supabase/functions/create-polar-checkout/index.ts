import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const POLAR_DISCOUNT_IDS: Record<number, string> = {
  1: "c3b14465-9006-4338-a3be-d7e04330ad56",
  2: "514718db-4d83-4bc4-8f5c-7e394699d272",
  3: "cdc271fb-fdb4-48b2-9c0e-192441e88366",
  4: "de82f412-7d6b-42d9-9646-6694d2de2769",
  5: "63c03834-f74f-46bf-b6c1-901497a70a5f",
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

    const effectiveWs = Math.min(
      Math.max(Math.floor(Number(profile?.best_weekly_ws) || 0), 0),
      5,
    );

    const polarApiRoot =
      Deno.env.get("POLAR_ENV") === "sandbox"
        ? "https://sandbox-api.polar.sh"
        : "https://api.polar.sh";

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

    const polarRes = await fetch(`${polarApiRoot}/v1/checkouts/`, {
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
