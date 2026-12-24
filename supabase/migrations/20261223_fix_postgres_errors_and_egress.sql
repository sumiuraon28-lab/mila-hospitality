-- MILA Hospitality Consultant — Supabase Fix for Postgres Errors & Egress Optimization
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Fix Postgres 400 errors ("column website_content.created_at does not exist")
--    Immediately fixes errors for both existing Play Store installs and future releases.
ALTER TABLE public.website_content
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- 2. Create public CDN-cached Storage bucket for CMS media (banners, portfolio, hero, vacancy posters)
--    Moving images out of Postgres Base64 columns into Storage eliminates database bloat & heavy DB egress.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cms-media',
  'cms-media',
  true,
  2097152, -- 2 MB max per image
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 2097152,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Allow public read access to CMS media (served via Supabase CDN)
DROP POLICY IF EXISTS "Public read cms-media" ON storage.objects;
CREATE POLICY "Public read cms-media"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'cms-media');

-- Restrict uploads/updates/deletes strictly to active MILA admins
DROP POLICY IF EXISTS "Admin write cms-media" ON storage.objects;
CREATE POLICY "Admin write cms-media"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'cms-media'
    AND EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = auth.uid() AND au.active = true
    )
  )
  WITH CHECK (
    bucket_id = 'cms-media'
    AND EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = auth.uid() AND au.active = true
    )
  );
