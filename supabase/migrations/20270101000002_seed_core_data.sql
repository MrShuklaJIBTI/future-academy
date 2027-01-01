-- FUTURE ACADEMY: Core reference data (singleton settings + exact Class 9-12 academic coverage).
-- No fabricated phone numbers, addresses, faculty history, or fake counts are seeded.

INSERT INTO public.website_settings (
  id,
  academy_name,
  tagline,
  about_title,
  about_content
)
VALUES (
  1,
  'FUTURE ACADEMY',
  'Focused Coaching for Classes 9 to 12 in Mathematics and Science',
  'About FUTURE ACADEMY',
  ''
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.classes (name, grade_number, description, display_order, is_active)
VALUES
  ('Class 9', 9, 'Foundation concepts in Mathematics and Science aligned with the NCERT syllabus.', 1, true),
  ('Class 10', 10, 'Board-focused preparation in Mathematics and Science aligned with the NCERT syllabus.', 2, true),
  ('Class 11', 11, 'Senior secondary Mathematics foundation covering core algebra, trigonometry, and calculus.', 3, true),
  ('Class 12', 12, 'Senior secondary Board Mathematics preparation with structured concept clarity and practice.', 4, true)
ON CONFLICT (grade_number) DO NOTHING;

INSERT INTO public.subjects (class_id, name, slug, description, ncert_book_url, display_order, is_active)
SELECT
  c.id,
  s.name,
  s.slug,
  s.description,
  'https://ncert.nic.in/textbook.php',
  s.display_order,
  true
FROM public.classes c
JOIN (
  VALUES
    (9, 'Mathematics', 'mathematics', 'Class 9 NCERT-aligned Mathematics notes, formulas, solved examples, and chapter assessments.', 1),
    (9, 'Science', 'science', 'Class 9 NCERT-aligned Science covering Physics, Chemistry, and Biology chapters.', 2),
    (10, 'Mathematics', 'mathematics', 'Class 10 Board NCERT-aligned Mathematics notes, formulas, solved examples, and tests.', 1),
    (10, 'Science', 'science', 'Class 10 Board NCERT-aligned Science covering Physics, Chemistry, and Biology chapters.', 2),
    (11, 'Mathematics', 'mathematics', 'Class 11 NCERT-aligned Mathematics chapters, formula sheets, and objective practice.', 1),
    (12, 'Mathematics', 'mathematics', 'Class 12 Board NCERT-aligned Mathematics chapters, formula sheets, and objective practice.', 1)
) AS s(grade_number, name, slug, description, display_order)
  ON c.grade_number = s.grade_number
ON CONFLICT (class_id, name) DO NOTHING;
