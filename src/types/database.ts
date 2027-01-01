export type AdminRole = "super_admin" | "admin";

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SocialLinks {
  youtube?: string;
  instagram?: string;
  facebook?: string;
  telegram?: string;
}

export interface WebsiteSettings {
  id: number;
  academy_name: string;
  tagline: string;
  logo_url: string | null;
  about_title: string;
  about_content: string;
  contact_phone: string;
  whatsapp_number: string;
  contact_email: string;
  address: string;
  google_maps_url: string;
  google_maps_embed_url: string;
  operating_hours: string;
  social_links: SocialLinks;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademyClass {
  id: string;
  name: string;
  grade_number: 9 | 10 | 11 | 12;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  class_id: string;
  name: "Mathematics" | "Science";
  slug: string;
  description: string;
  ncert_book_url: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  subject_id: string;
  chapter_number: number;
  title: string;
  description: string;
  ncert_reference_note: string;
  ncert_official_url: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type StudyResourceType =
  | "chapter_notes"
  | "important_formulas"
  | "solved_examples"
  | "practice_questions"
  | "additional_resources";

export interface StudyResource {
  id: string;
  chapter_id: string;
  title: string;
  description: string;
  resource_type: StudyResourceType;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  external_url: string | null;
  is_published: boolean;
  display_order: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export type EnquiryStatus = "new" | "contacted" | "enrolled" | "closed";

export interface AdmissionEnquiry {
  id: string;
  student_name: string;
  parent_name: string;
  contact_number: string;
  current_class: "Class 9" | "Class 10" | "Class 11" | "Class 12";
  interested_subject: "Mathematics" | "Science" | "Mathematics & Science";
  school_name: string | null;
  message: string | null;
  status: EnquiryStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export type AnnouncementCategory = "holiday" | "general" | "exam" | "admission";

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  is_active: boolean;
  published_at: string;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestRecord {
  id: string;
  chapter_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking_enabled: boolean;
  negative_marks_per_question: number;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type OptionLabel = "A" | "B" | "C" | "D";

export interface PublicOption {
  id: string;
  question_id: string;
  option_label: OptionLabel;
  option_text: string;
  display_order: number;
}

export interface AdminOption extends PublicOption {
  is_correct: boolean;
  created_at: string;
}

export interface PublicQuestion {
  id: string;
  test_id: string;
  question_text: string;
  marks: number | null;
  display_order: number;
  options: PublicOption[];
}

export interface AdminQuestion {
  id: string;
  test_id: string;
  question_text: string;
  marks: number | null;
  explanation: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
  options: AdminOption[];
}

export type AttemptStatus = "in_progress" | "submitted" | "auto_submitted";

export interface TestAttempt {
  id: string;
  test_id: string;
  student_name: string;
  student_class: string | null;
  student_contact: string | null;
  status: AttemptStatus;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  time_taken_seconds: number | null;
  total_marks: number;
  marks_obtained: number;
  correct_count: number;
  incorrect_count: number;
  unattempted_count: number;
  accuracy_percent: number;
  created_at: string;
  updated_at: string;
}

export interface ReviewQuestionItem {
  question_id: string;
  question_text: string;
  marks: number;
  marks_awarded: number;
  selected_option_id: string | null;
  correct_option_id: string;
  is_correct: boolean;
  explanation: string | null;
  options: Array<{
    id: string;
    option_label: OptionLabel;
    option_text: string;
    is_correct: boolean;
  }>;
}

export interface TestResultResponse {
  attempt: TestAttempt;
  test: {
    id: string;
    title: string;
    duration_minutes: number;
    marks_per_question: number;
    negative_marking_enabled: boolean;
    negative_marks_per_question: number;
  };
  review: ReviewQuestionItem[];
}
