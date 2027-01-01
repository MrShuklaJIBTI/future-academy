import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { supabase } = auth.context;
  const [classesRes, subjectsRes, chaptersRes, resourcesRes] = await Promise.all([
    supabase.from("classes").select("*").order("display_order", { ascending: true }),
    supabase.from("subjects").select("*").order("display_order", { ascending: true }),
    supabase.from("chapters").select("*").order("chapter_number", { ascending: true }),
    supabase.from("study_resources").select("*").order("display_order", { ascending: true }),
  ]);

  if (classesRes.error || subjectsRes.error || chaptersRes.error || resourcesRes.error) {
    return jsonError("Unable to load curriculum data.", 500);
  }

  return jsonOk({
    classes: classesRes.data ?? [],
    subjects: subjectsRes.data ?? [],
    chapters: chaptersRes.data ?? [],
    resources: resourcesRes.data ?? [],
  });
}
