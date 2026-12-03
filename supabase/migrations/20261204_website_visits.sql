-- ============================================================================
-- MILA Hospitality Consultant — Live Website Visitor & Conversion Tracker
-- Run once in Supabase SQL Editor to activate live tracking in Admin Portal
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.website_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL CHECK (char_length(session_id) BETWEEN 4 AND 80),
  event_type text NOT NULL DEFAULT 'page_view'
    CHECK (event_type IN ('page_view', 'whatsapp_click', 'call_click', 'enquiry_click')),
  page_path text NOT NULL CHECK (char_length(page_path) BETWEEN 1 AND 260),
  page_title text NOT NULL DEFAULT '' CHECK (char_length(page_title) <= 180),
  device_type text NOT NULL DEFAULT 'Mobile'
    CHECK (device_type IN ('Mobile', 'Tablet', 'Desktop')),
  os_name text NOT NULL DEFAULT 'Unknown' CHECK (char_length(os_name) <= 40),
  source_label text NOT NULL DEFAULT 'Direct' CHECK (char_length(source_label) <= 60),
  referrer_host text NOT NULL DEFAULT '' CHECK (char_length(referrer_host) <= 120),
  utm_source text NOT NULL DEFAULT '' CHECK (char_length(utm_source) <= 60),
  event_label text NOT NULL DEFAULT '' CHECK (char_length(event_label) <= 120),
  screen_size text NOT NULL DEFAULT '' CHECK (char_length(screen_size) <= 24),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_website_visits_created_desc
  ON public.website_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_website_visits_event_created
  ON public.website_visits (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_website_visits_page_path
  ON public.website_visits (page_path);

ALTER TABLE public.website_visits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.website_visits FROM PUBLIC;
GRANT INSERT ON public.website_visits TO anon, authenticated;
GRANT SELECT, DELETE ON public.website_visits TO authenticated;

DROP POLICY IF EXISTS website_visits_public_insert ON public.website_visits;
CREATE POLICY website_visits_public_insert
  ON public.website_visits
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(page_path) BETWEEN 1 AND 260
    AND char_length(session_id) BETWEEN 4 AND 80
    AND event_type IN ('page_view', 'whatsapp_click', 'call_click', 'enquiry_click')
    AND device_type IN ('Mobile', 'Tablet', 'Desktop')
  );

DROP POLICY IF EXISTS website_visits_admin_select ON public.website_visits;
CREATE POLICY website_visits_admin_select
  ON public.website_visits
  FOR SELECT
  TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN']));

DROP POLICY IF EXISTS website_visits_admin_delete ON public.website_visits;
CREATE POLICY website_visits_admin_delete
  ON public.website_visits
  FOR DELETE
  TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN']));
