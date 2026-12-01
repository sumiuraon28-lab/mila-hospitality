-- MILA HOSPITALITY CONSULTANT — Self-Service Account Deletion RPC (Google Play Compliance)
-- Allows any authenticated customer or job seeker to permanently delete their own account
-- and personal data from inside the MILA app without touching admin accounts or other users.

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to delete account.' USING ERRCODE = '42501';
  END IF;

  -- Safety guard: prevent active MILA Admin accounts from being deleted via the customer app
  IF EXISTS (
    SELECT 1
    FROM public.admin_users a
    WHERE a.user_id = v_uid
      AND a.active = true
  ) THEN
    RAISE EXCEPTION 'Administrator accounts cannot be deleted from the customer app.' USING ERRCODE = '42501';
  END IF;

  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = v_uid;

  -- Delete user-owned records across customer & candidate tables
  DELETE FROM public.notifications WHERE user_id = v_uid;
  DELETE FROM public.saved_jobs WHERE user_id = v_uid;
  DELETE FROM public.job_applications WHERE user_id = v_uid;
  DELETE FROM public.service_enquiries WHERE user_id = v_uid;
  DELETE FROM public.candidate_preferences WHERE user_id = v_uid;
  DELETE FROM public.candidate_profiles WHERE user_id = v_uid;
  DELETE FROM public.client_profiles WHERE user_id = v_uid;

  IF to_regclass('public.ai_chat_logs') IS NOT NULL AND v_email IS NOT NULL THEN
    DELETE FROM public.ai_chat_logs WHERE lower(user_email) = v_email;
  END IF;

  DELETE FROM public.user_profiles WHERE id = v_uid;

  -- Permanently remove the user's Supabase Auth login record
  DELETE FROM auth.users WHERE id = v_uid;

  RETURN jsonb_build_object('deleted', true, 'user_id', v_uid);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

NOTIFY pgrst, 'reload schema';
