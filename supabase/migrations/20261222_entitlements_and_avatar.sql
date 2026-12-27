-- Migrasi referensi aditif: dijalankan manual oleh pemilik di Supabase SQL Editor.
-- Tidak mengubah alur is_premium Google Calendar Sync/Polar maupun migrasi sebelumnya.

CREATE TABLE IF NOT EXISTS public.user_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('skin', 'theme', 'frame', 'addon')),
  item_id text NOT NULL,
  source text NOT NULL CHECK (source IN ('qris', 'polar', 'play_billing', 'promo', 'bundle')),
  order_ref text,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE (user_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_user_entitlements_user
  ON public.user_entitlements (user_id)
  WHERE revoked_at IS NULL;

ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "entitlements_select_own" ON public.user_entitlements;
CREATE POLICY "entitlements_select_own"
  ON public.user_entitlements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Tanpa policy INSERT/UPDATE/DELETE untuk anon/authenticated.
-- Penulisan hak akses hanya boleh melalui service_role / Edge Function webhook.

-- =============================================================================
-- OPSIONAL: Bucket Storage `avatars`
-- Aktifkan blok di bawah HANYA jika PROFILE_PHOTO_SYNC_MODE = 'single_avatar_upload'.
-- =============================================================================
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('avatars', 'avatars', false, 51200, ARRAY['image/webp', 'image/jpeg'])
-- ON CONFLICT (id) DO NOTHING;
--
-- DROP POLICY IF EXISTS "avatar_rw_own" ON storage.objects;
-- CREATE POLICY "avatar_rw_own"
--   ON storage.objects
--   FOR ALL
--   TO authenticated
--   USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
--   WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
