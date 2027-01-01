import { getPublishedStudyCatalog } from "@/lib/data/public";
import { jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId")?.trim() || "";
  const subjectId = searchParams.get("subjectId")?.trim() || "";
  const chapterId = searchParams.get("chapterId")?.trim() || "";
  const type = searchParams.get("type")?.trim() || "";
  const query = searchParams.get("q")?.trim().toLowerCase() || "";

  const catalog = await getPublishedStudyCatalog();

  const subjects = classId
    ? catalog.subjects.filter((s) => s.class_id === classId)
    : catalog.subjects;

  const subjectIds = new Set(subjects.map((s) => s.id));
  let chapters = catalog.chapters.filter((ch) =>
    subjectId ? ch.subject_id === subjectId : subjectIds.has(ch.subject_id)
  );
  if (chapterId) {
    chapters = chapters.filter((ch) => ch.id === chapterId);
  }

  const chapterIds = new Set(chapters.map((ch) => ch.id));
  let resources = catalog.resources.filter((r) => chapterIds.has(r.chapter_id));

  if (type) {
    resources = resources.filter((r) => r.resource_type === type);
  }

  if (query) {
    resources = resources.filter((r) => {
      const ch = chapters.find((c) => c.id === r.chapter_id);
      return (
        r.title.toLowerCase().includes(query) ||
        r.description.toLowerCase().includes(query) ||
        (r.file_name?.toLowerCase().includes(query) ?? false) ||
        (ch?.title.toLowerCase().includes(query) ?? false)
      );
    });
    const matchedChapterIds = new Set(resources.map((r) => r.chapter_id));
    chapters = chapters.filter(
      (ch) =>
        matchedChapterIds.has(ch.id) ||
        ch.title.toLowerCase().includes(query) ||
        ch.description.toLowerCase().includes(query)
    );
  }

  return jsonOk({
    classes: catalog.classes,
    subjects,
    chapters,
    resources,
  });
}
