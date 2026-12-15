-- Ensure Lifetime Premium and Polar order tracking columns exist on public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_premium boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS premium_purchased_at timestamptz,
  ADD COLUMN IF NOT EXISTS polar_order_id text,
  ADD COLUMN IF NOT EXISTS premium_paid_usd numeric(10, 2);

CREATE INDEX IF NOT EXISTS idx_profiles_polar_order_id
  ON public.profiles (polar_order_id)
  WHERE polar_order_id IS NOT NULL;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO service_role;
