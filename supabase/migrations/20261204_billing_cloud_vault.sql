-- ============================================================================
-- MILA Hospitality Consultant — Admin Billing Cloud Vault
-- Syncs Client Invoices, Quotations, Terms & Conditions PDFs, Client Directory
-- and Business Profile across all MILA Admin devices via Supabase (Admin-Only)
-- Run once in Supabase SQL Editor to activate automatic cross-device sync.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.admin_billing_vault (
  storage_key text PRIMARY KEY CHECK (
    storage_key IN (
      'mila_invoice_business_v1',
      'mila_invoice_records_v1',
      'mila_quotation_records_v1',
      'mila_invoice_clients_v1',
      'mila_invoice_seq_v1',
      'mila_quotation_seq_v1',
      'mila_terms_records_v1',
      'mila_terms_seq_v1',
      'mila_invoice_active_draft_v1',
      'mila_quotation_active_draft_v1',
      'mila_terms_active_draft_v1'
    )
  ),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_billing_vault_updated_at
  ON public.admin_billing_vault (updated_at DESC);

ALTER TABLE public.admin_billing_vault ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_billing_vault FROM PUBLIC;
REVOKE ALL ON public.admin_billing_vault FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_billing_vault TO authenticated;

DROP POLICY IF EXISTS admin_billing_vault_select ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_select
  ON public.admin_billing_vault
  FOR SELECT
  TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN']));

DROP POLICY IF EXISTS admin_billing_vault_insert ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_insert
  ON public.admin_billing_vault
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']));

DROP POLICY IF EXISTS admin_billing_vault_update ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_update
  ON public.admin_billing_vault
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']))
  WITH CHECK (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']));

DROP POLICY IF EXISTS admin_billing_vault_delete ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_delete
  ON public.admin_billing_vault
  FOR DELETE
  TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN']));
