-- FUTURE ACADEMY: Initial relational schema, constraints, indexes, triggers, RLS, and storage buckets.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Admin users table (linked to Supabase Auth users)
CREATE TABLE public.admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function for RLS policies without recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- 3. Website settings (singleton row id = 1)
CREATE TABLE public.website_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  academy_name text NOT NULL DEFAULT 'FUTURE ACADEMY' CHECK (char_length(trim(academy_name)) >= 2),
  tagline text NOT NULL DEFAULT '',
  logo_url text,
  about_title text NOT NULL DEFAULT 'About FUTURE ACADEMY',
  about_content text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  whatsapp_number text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  google_maps_url text NOT NULL DEFAULT '',
  google_maps_embed_url text NOT NULL DEFAULT '',
  operating_hours text NOT NULL DEFAULT '',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_website_settings_updated_at
  BEFORE UPDATE ON public.website_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Classes (Class 9 to Class 12)
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  grade_number smallint NOT NULL UNIQUE CHECK (grade_number IN (9, 10, 11, 12)),
  description text NOT NULL DEFAULT '',
  display_order smallint NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Subjects per class
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (name IN ('Mathematics', 'Science')),
  slug text NOT NULL,
  description text NOT NULL DEFAULT '',
  ncert_book_url text NOT NULL DEFAULT 'https://ncert.nic.in/textbook.php',
  display_order smallint NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, name),
  UNIQUE (class_id, slug)
);

CREATE INDEX idx_subjects_class_id ON public.subjects(class_id);

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Chapters
CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  chapter_number smallint NOT NULL CHECK (chapter_number > 0),
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text NOT NULL DEFAULT '',
  ncert_reference_note text NOT NULL DEFAULT '',
  ncert_official_url text NOT NULL DEFAULT 'https://ncert.nic.in/textbook.php',
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, chapter_number)
);

CREATE INDEX idx_chapters_subject_published ON public.chapters(subject_id, is_published, chapter_number);

CREATE TRIGGER trg_chapters_updated_at
  BEFORE UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Study resources
CREATE TABLE public.study_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text NOT NULL DEFAULT '',
  resource_type text NOT NULL CHECK (
    resource_type IN (
      'chapter_notes',
      'important_formulas',
      'solved_examples',
      'practice_questions',
      'additional_resources'
    )
  ),
  file_path text,
  file_name text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR file_size_bytes > 0),
  mime_type text,
  external_url text,
  is_published boolean NOT NULL DEFAULT false,
  display_order smallint NOT NULL DEFAULT 0,
  uploaded_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_resource_source CHECK (file_path IS NOT NULL OR external_url IS NOT NULL)
);

CREATE INDEX idx_study_resources_chapter_published ON public.study_resources(chapter_id, is_published, display_order);

CREATE TRIGGER trg_study_resources_updated_at
  BEFORE UPDATE ON public.study_resources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Admission enquiries
CREATE TABLE public.admission_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name text NOT NULL CHECK (char_length(trim(student_name)) >= 2),
  parent_name text NOT NULL CHECK (char_length(trim(parent_name)) >= 2),
  contact_number text NOT NULL CHECK (contact_number ~ '^[6-9][0-9]{9}$'),
  current_class text NOT NULL CHECK (current_class IN ('Class 9', 'Class 10', 'Class 11', 'Class 12')),
  interested_subject text NOT NULL CHECK (interested_subject IN ('Mathematics', 'Science', 'Mathematics & Science')),
  school_name text,
  message text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'enrolled', 'closed')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_enquiries_status_created ON public.admission_enquiries(status, created_at DESC);
CREATE INDEX idx_enquiries_class_created ON public.admission_enquiries(current_class, created_at DESC);

CREATE TRIGGER trg_admission_enquiries_updated_at
  BEFORE UPDATE ON public.admission_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Announcements & Holiday notices
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  content text NOT NULL CHECK (char_length(trim(content)) >= 2),
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('holiday', 'general', 'exam', 'admission')),
  is_active boolean NOT NULL DEFAULT true,
  published_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_announcement_dates CHECK (expires_at IS NULL OR expires_at > published_at)
);

CREATE INDEX idx_announcements_active_dates ON public.announcements(is_active, published_at DESC, expires_at);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Online MCQ Tests
CREATE TABLE public.tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text NOT NULL DEFAULT '',
  duration_minutes integer NOT NULL CHECK (duration_minutes >= 1 AND duration_minutes <= 300),
  marks_per_question numeric(6,2) NOT NULL DEFAULT 1 CHECK (marks_per_question > 0),
  negative_marking_enabled boolean NOT NULL DEFAULT false,
  negative_marks_per_question numeric(6,2) NOT NULL DEFAULT 0 CHECK (negative_marks_per_question >= 0),
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tests_chapter_published ON public.tests(chapter_id, is_published);

CREATE TRIGGER trg_tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. Questions
CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  question_text text NOT NULL CHECK (char_length(trim(question_text)) >= 2),
  marks numeric(6,2) CHECK (marks IS NULL OR marks > 0),
  explanation text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_questions_test_order ON public.questions(test_id, display_order, created_at);

CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. Answer Options
CREATE TABLE public.answer_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  option_label text NOT NULL CHECK (option_label IN ('A', 'B', 'C', 'D')),
  option_text text NOT NULL CHECK (char_length(trim(option_text)) >= 1),
  is_correct boolean NOT NULL DEFAULT false,
  display_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, option_label)
);

CREATE INDEX idx_answer_options_question ON public.answer_options(question_id, display_order);
CREATE UNIQUE INDEX idx_one_correct_option_per_question ON public.answer_options(question_id) WHERE is_correct = true;

-- 13. Test Attempts
CREATE TABLE public.test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  student_name text NOT NULL CHECK (char_length(trim(student_name)) >= 2),
  student_class text,
  student_contact text,
  attempt_token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'auto_submitted')),
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  submitted_at timestamptz,
  time_taken_seconds integer CHECK (time_taken_seconds IS NULL OR time_taken_seconds >= 0),
  total_marks numeric(8,2) NOT NULL DEFAULT 0,
  marks_obtained numeric(8,2) NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  incorrect_count integer NOT NULL DEFAULT 0,
  unattempted_count integer NOT NULL DEFAULT 0,
  accuracy_percent numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_test_attempts_test_created ON public.test_attempts(test_id, created_at DESC);

CREATE TRIGGER trg_test_attempts_updated_at
  BEFORE UPDATE ON public.test_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 14. Test Responses
CREATE TABLE public.test_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.test_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  selected_option_id uuid REFERENCES public.answer_options(id) ON DELETE SET NULL,
  is_correct boolean NOT NULL DEFAULT false,
  marks_awarded numeric(6,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_test_responses_attempt ON public.test_responses(attempt_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_responses ENABLE ROW LEVEL SECURITY;

-- admin_users: admins can read their own row; service_role manages provisioning
CREATE POLICY "admin_users_select_self"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = id AND is_active = true);

-- website_settings: public read, admin write
CREATE POLICY "website_settings_public_read"
  ON public.website_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "website_settings_admin_all"
  ON public.website_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- classes: public read active, admin all
CREATE POLICY "classes_public_read"
  ON public.classes FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "classes_admin_all"
  ON public.classes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- subjects: public read active, admin all
CREATE POLICY "subjects_public_read"
  ON public.subjects FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "subjects_admin_all"
  ON public.subjects FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- chapters: public read published, admin all
CREATE POLICY "chapters_public_read"
  ON public.chapters FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

CREATE POLICY "chapters_admin_all"
  ON public.chapters FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- study_resources: public read only when both resource and chapter are published; admin all
CREATE POLICY "study_resources_public_read"
  ON public.study_resources FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.chapters c
      WHERE c.id = study_resources.chapter_id
        AND c.is_published = true
    )
  );

CREATE POLICY "study_resources_admin_all"
  ON public.study_resources FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- admission_enquiries: admin only (public submissions routed through validated & rate-limited server API)
CREATE POLICY "admission_enquiries_admin_all"
  ON public.admission_enquiries FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- announcements: public read active within publish/expiry window; admin all
CREATE POLICY "announcements_public_read"
  ON public.announcements FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND published_at <= now()
    AND (expires_at IS NULL OR expires_at > now())
  );

CREATE POLICY "announcements_admin_all"
  ON public.announcements FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- tests: public read published tests (metadata only) where chapter is published; admin all
CREATE POLICY "tests_public_read"
  ON public.tests FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.chapters c
      WHERE c.id = tests.chapter_id
        AND c.is_published = true
    )
  );

CREATE POLICY "tests_admin_all"
  ON public.tests FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- questions, answer_options, test_attempts, test_responses:
-- Strictly admin-only via RLS! Students access sanitized test questions (without is_correct or explanation)
-- and submit attempts exclusively via Next.js server API routes using server-side verification.
CREATE POLICY "questions_admin_all"
  ON public.questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "answer_options_admin_all"
  ON public.answer_options FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "test_attempts_admin_all"
  ON public.test_attempts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "test_responses_admin_all"
  ON public.test_responses FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('study-materials', 'study-materials', false, 20971520, ARRAY['application/pdf']),
  ('site-assets', 'site-assets', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Admins can upload/update/delete/read in study-materials; students access published PDFs through server-verified API route.
CREATE POLICY "study_materials_admin_manage"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'study-materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'study-materials' AND public.is_admin());

-- Public can view site-assets (e.g., uploaded academy logo); only admins can manage.
CREATE POLICY "site_assets_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'site-assets');

CREATE POLICY "site_assets_admin_manage"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'site-assets' AND public.is_admin())
  WITH CHECK (bucket_id = 'site-assets' AND public.is_admin());
