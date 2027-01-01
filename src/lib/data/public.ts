import { isSupabaseConfigured } from "@/lib/env";
import { createPublicReadSupabaseClient } from "@/lib/supabase/server";
import type {
  AcademyClass,
  Announcement,
  Chapter,
  StudyResource,
  Subject,
  WebsiteSettings,
} from "@/types/database";

export const DEFAULT_PUBLIC_SETTINGS: WebsiteSettings = {
  id: 1,
  academy_name: "FUTURE ACADEMY",
  tagline: "Focused Coaching for Classes 9 to 12 in Mathematics and Science",
  logo_url: null,
  about_title: "About FUTURE ACADEMY",
  about_content: "",
  contact_phone: "",
  whatsapp_number: "",
  contact_email: "",
  address: "",
  google_maps_url: "",
  google_maps_embed_url: "",
  operating_hours: "",
  social_links: {},
  updated_by: null,
  created_at: "",
  updated_at: "",
};

export interface PublicCourseItem {
  classItem: AcademyClass;
  subjects: Subject[];
}

export async function getWebsiteSettings(): Promise<{
  configured: boolean;
  settings: WebsiteSettings;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, settings: DEFAULT_PUBLIC_SETTINGS };
  }

  try {
    const supabase = createPublicReadSupabaseClient();
    const { data, error } = await supabase
      .from("website_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle<WebsiteSettings>();

    if (error || !data) {
      return { configured: true, settings: DEFAULT_PUBLIC_SETTINGS };
    }
    return { configured: true, settings: data };
  } catch {
    return { configured: true, settings: DEFAULT_PUBLIC_SETTINGS };
  }
}

export async function getActiveAnnouncements(limit = 10): Promise<Announcement[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createPublicReadSupabaseClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .lte("published_at", nowIso)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("published_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data as Announcement[];
  } catch {
    return [];
  }
}

export async function getPublicCurriculum(): Promise<{
  classes: AcademyClass[];
  subjects: Subject[];
  courses: PublicCourseItem[];
}> {
  if (!isSupabaseConfigured()) {
    return { classes: [], subjects: [], courses: [] };
  }

  try {
    const supabase = createPublicReadSupabaseClient();
    const [classesRes, subjectsRes] = await Promise.all([
      supabase
        .from("classes")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("subjects")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
    ]);

    const classes = (classesRes.data ?? []) as AcademyClass[];
    const subjects = (subjectsRes.data ?? []) as Subject[];

    const courses = classes.map((classItem) => ({
      classItem,
      subjects: subjects.filter((s) => s.class_id === classItem.id),
    }));

    return { classes, subjects, courses };
  } catch {
    return { classes: [], subjects: [], courses: [] };
  }
}

export interface StudyChapterBundle {
  chapter: Chapter;
  resources: StudyResource[];
}

export async function getPublishedStudyCatalog(): Promise<{
  configured: boolean;
  classes: AcademyClass[];
  subjects: Subject[];
  chapters: Chapter[];
  resources: StudyResource[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      classes: [],
      subjects: [],
      chapters: [],
      resources: [],
    };
  }

  try {
    const supabase = createPublicReadSupabaseClient();
    const [classesRes, subjectsRes, chaptersRes, resourcesRes] = await Promise.all([
      supabase
        .from("classes")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("subjects")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("chapters")
        .select("*")
        .eq("is_published", true)
        .order("chapter_number", { ascending: true }),
      supabase
        .from("study_resources")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
    ]);

    const chapters = (chaptersRes.data ?? []) as Chapter[];
    const publishedChapterIds = new Set(chapters.map((c) => c.id));
    const resources = ((resourcesRes.data ?? []) as StudyResource[]).filter(
      (r) =>
        publishedChapterIds.has(r.chapter_id) &&
        Boolean(r.file_path || r.external_url)
    );

    return {
      configured: true,
      classes: (classesRes.data ?? []) as AcademyClass[],
      subjects: (subjectsRes.data ?? []) as Subject[],
      chapters,
      resources,
    };
  } catch {
    return {
      configured: true,
      classes: [],
      subjects: [],
      chapters: [],
      resources: [],
    };
  }
}

export interface PublicTestListItem {
  id: string;
  chapter_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking_enabled: boolean;
  negative_marks_per_question: number;
  chapter_number: number;
  chapter_title: string;
  subject_id: string;
  subject_name: string;
  class_id: string;
  class_name: string;
  grade_number: number;
  question_count: number;
}

export async function getPublishedTestsCatalog(): Promise<{
  configured: boolean;
  tests: PublicTestListItem[];
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, tests: [] };
  }

  try {
    const supabase = createPublicReadSupabaseClient();
    const [classesRes, subjectsRes, chaptersRes, testsRes] = await Promise.all([
      supabase.from("classes").select("*").eq("is_active", true),
      supabase.from("subjects").select("*").eq("is_active", true),
      supabase.from("chapters").select("*").eq("is_published", true),
      supabase
        .from("tests")
        .select(
          "id, chapter_id, title, description, duration_minutes, marks_per_question, negative_marking_enabled, negative_marks_per_question, is_published, created_at"
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
    ]);

    const classesMap = new Map(
      ((classesRes.data ?? []) as AcademyClass[]).map((c) => [c.id, c])
    );
    const subjectsMap = new Map(
      ((subjectsRes.data ?? []) as Subject[]).map((s) => [s.id, s])
    );
    const chaptersMap = new Map(
      ((chaptersRes.data ?? []) as Chapter[]).map((ch) => [ch.id, ch])
    );

    const tests = testsRes.data ?? [];
    if (tests.length === 0) {
      return { configured: true, tests: [] };
    }

    // Question counts are computed via admin/service client only for count aggregation (never exposing questions/answers).
    let countsByTestId = new Map<string, number>();
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { createAdminSupabaseClient } = await import("@/lib/supabase/server");
      const adminClient = createAdminSupabaseClient();
      const testIds = tests.map((t) => t.id);
      const { data: qRows } = await adminClient
        .from("questions")
        .select("test_id")
        .in("test_id", testIds);
      if (qRows) {
        countsByTestId = new Map();
        for (const row of qRows as Array<{ test_id: string }>) {
          countsByTestId.set(row.test_id, (countsByTestId.get(row.test_id) ?? 0) + 1);
        }
      }
    }

    const items: PublicTestListItem[] = [];
    for (const t of tests) {
      const chapter = chaptersMap.get(t.chapter_id);
      if (!chapter) continue;
      const subject = subjectsMap.get(chapter.subject_id);
      if (!subject) continue;
      const cls = classesMap.get(subject.class_id);
      if (!cls) continue;
      const qCount = countsByTestId.get(t.id) ?? 0;
      if (qCount === 0) continue;

      items.push({
        id: t.id,
        chapter_id: t.chapter_id,
        title: t.title,
        description: t.description,
        duration_minutes: t.duration_minutes,
        marks_per_question: Number(t.marks_per_question),
        negative_marking_enabled: t.negative_marking_enabled,
        negative_marks_per_question: Number(t.negative_marks_per_question),
        chapter_number: chapter.chapter_number,
        chapter_title: chapter.title,
        subject_id: subject.id,
        subject_name: subject.name,
        class_id: cls.id,
        class_name: cls.name,
        grade_number: cls.grade_number,
        question_count: qCount,
      });
    }

    return { configured: true, tests: items };
  } catch {
    return { configured: true, tests: [] };
  }
}
