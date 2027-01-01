import { getPublishedTestsCatalog } from "@/lib/data/public";
import { jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId")?.trim() || "";
  const subjectId = searchParams.get("subjectId")?.trim() || "";
  const chapterId = searchParams.get("chapterId")?.trim() || "";

  const { tests } = await getPublishedTestsCatalog();
  const filtered = tests.filter((t) => {
    if (classId && t.class_id !== classId) return false;
    if (subjectId && t.subject_id !== subjectId) return false;
    if (chapterId && t.chapter_id !== chapterId) return false;
    return true;
  });

  return jsonOk({ tests: filtered });
}
