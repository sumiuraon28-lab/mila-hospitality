-- ============================================================================
-- MILA Hospitality Consultant — Optional Geo Columns for website_visits
-- Note: State & City tracking ALREADY works automatically without running this
-- via structured event_label metadata; run this optionally if you also want
-- dedicated indexed SQL columns for custom database reporting.
-- ============================================================================

ALTER TABLE public.website_visits
  ADD COLUMN IF NOT EXISTS visitor_city text NOT NULL DEFAULT '' CHECK (char_length(visitor_city) <= 60),
  ADD COLUMN IF NOT EXISTS visitor_state text NOT NULL DEFAULT '' CHECK (char_length(visitor_state) <= 60),
  ADD COLUMN IF NOT EXISTS visitor_country text NOT NULL DEFAULT '' CHECK (char_length(visitor_country) <= 60);

CREATE INDEX IF NOT EXISTS idx_website_visits_state_created
  ON public.website_visits (visitor_state, created_at DESC);
