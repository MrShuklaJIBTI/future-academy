-- FUTURE ACADEMY: Explicit least-privilege PostgreSQL role grants for anon, authenticated, and service_role.
-- Required for tables created via SQL Editor when default schema privileges are restricted.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role (server-side API routes & CLI provisioning)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Public anon role: read-only access strictly on public-facing tables (further filtered by RLS)
GRANT SELECT ON
  public.website_settings,
  public.classes,
  public.subjects,
  public.chapters,
  public.study_resources,
  public.announcements,
  public.tests
TO anon;

-- Authenticated role (admins, strictly gated by RLS policies using public.is_admin())
GRANT SELECT ON public.admin_users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.website_settings,
  public.classes,
  public.subjects,
  public.chapters,
  public.study_resources,
  public.admission_enquiries,
  public.announcements,
  public.tests,
  public.questions,
  public.answer_options,
  public.test_attempts,
  public.test_responses
TO authenticated;
