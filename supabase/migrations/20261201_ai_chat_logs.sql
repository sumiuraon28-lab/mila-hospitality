-- MILA HOSPITALITY CONSULTANT — AI Concierge Chat Logs Migration
-- Records conversations between app visitors/clients and MILA AI Concierge
-- so administrators can review transcripts and follow up on leads in the Admin Portal.
-- Run this once in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.ai_chat_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL CHECK (char_length(trim(session_id)) BETWEEN 1 AND 120),
  sender text NOT NULL CHECK (sender IN ('user', 'assistant')),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 8000),
  user_name text NOT NULL DEFAULT '',
  user_email text NOT NULL DEFAULT '',
  user_phone text NOT NULL DEFAULT '',
  user_role text NOT NULL DEFAULT 'GUEST',
  recommended_service text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_session_created
  ON public.ai_chat_logs (session_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_created_desc
  ON public.ai_chat_logs (created_at DESC);

ALTER TABLE public.ai_chat_logs ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT INSERT ON public.ai_chat_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.ai_chat_logs TO authenticated;

-- App visitors and signed-in clients can append their chat messages (write-only)
DROP POLICY IF EXISTS ai_chat_logs_insert_app ON public.ai_chat_logs;
CREATE POLICY ai_chat_logs_insert_app
  ON public.ai_chat_logs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    sender IN ('user', 'assistant')
    AND char_length(trim(message)) BETWEEN 1 AND 8000
    AND char_length(trim(session_id)) BETWEEN 1 AND 120
  );

-- Only verified MILA admins can read recorded AI chat transcripts
DROP POLICY IF EXISTS ai_chat_logs_select_admin ON public.ai_chat_logs;
CREATE POLICY ai_chat_logs_select_admin
  ON public.ai_chat_logs
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN'])
  );

-- Super Admin & Consultants can delete old/test transcripts
DROP POLICY IF EXISTS ai_chat_logs_delete_admin ON public.ai_chat_logs;
CREATE POLICY ai_chat_logs_delete_admin
  ON public.ai_chat_logs
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT'])
  );

NOTIFY pgrst, 'reload schema';
