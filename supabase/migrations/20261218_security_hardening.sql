-- ============================================================================
-- MILA Hospitality Consultant — Security Hardening Migration (Idempotent)
-- Run once in Supabase SQL Editor to lock down client enquiry updates,
-- enforce FORCE RLS on auxiliary tables, and restrict RPC execution scope.
-- ============================================================================

-- 1. Tighten client UPDATE permissions on public.service_enquiries
-- Clients may only keep their current status or withdraw their own enquiry;
-- they can never self-promote status (e.g. to CONVERTED) or alter consultant fields.
DROP POLICY IF EXISTS service_enquiries_update ON public.service_enquiries;
CREATE POLICY service_enquiries_update ON public.service_enquiries
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin_with_role(ARRAY['SUPER_ADMIN'])
    OR (
      public.is_admin_with_role(ARRAY['CONSULTANT'])
      AND assigned_consultant_id = auth.uid()
    )
  )
  WITH CHECK (
    (
      user_id = auth.uid()
      AND status IN ('SUBMITTED', 'WITHDRAWN')
    )
    OR public.is_admin_with_role(ARRAY['SUPER_ADMIN'])
    OR (
      public.is_admin_with_role(ARRAY['CONSULTANT'])
      AND assigned_consultant_id = auth.uid()
    )
  );

-- 2. Trigger guard: prevent non-admin clients from altering admin-managed columns
-- (status escalation, assigned_consultant_id, assigned_consultant_email, consultant_notes, reference_code)
CREATE OR REPLACE FUNCTION public.protect_service_enquiry_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']) THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.reference_code IS DISTINCT FROM OLD.reference_code
     OR NEW.assigned_consultant_id IS DISTINCT FROM OLD.assigned_consultant_id
     OR NEW.assigned_consultant_email IS DISTINCT FROM OLD.assigned_consultant_email
     OR NEW.consultant_notes IS DISTINCT FROM OLD.consultant_notes THEN
    RAISE EXCEPTION 'Only MILA consultants or administrators may modify assignment or internal notes.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'WITHDRAWN' THEN
    RAISE EXCEPTION 'Clients may only withdraw an enquiry.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_service_enquiry_admin_fields ON public.service_enquiries;
CREATE TRIGGER trg_protect_service_enquiry_admin_fields
  BEFORE UPDATE ON public.service_enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_service_enquiry_admin_fields();

-- 3. Enforce FORCE ROW LEVEL SECURITY on auxiliary tables if present
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'ai_chat_logs',
    'admin_billing_vault',
    'website_visits',
    'testimonials'
  ] LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);
    END IF;
  END LOOP;
END;
$$;

-- 4. Revoke PUBLIC execute on candidate matching RPC (keep authenticated only)
DO $$
BEGIN
  IF to_regprocedure('public.match_eligible_candidates_for_vacancy(uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.match_eligible_candidates_for_vacancy(uuid) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION public.match_eligible_candidates_for_vacancy(uuid) TO authenticated;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
