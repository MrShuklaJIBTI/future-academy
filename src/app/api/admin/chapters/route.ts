import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { chapterSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = chapterSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid chapter details.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("chapters")
    .insert({
      subject_id: parsed.data.subjectId,
      chapter_number: parsed.data.chapterNumber,
      title: parsed.data.title,
      description: parsed.data.description,
      ncert_reference_note: parsed.data.ncertReferenceNote,
      ncert_official_url: parsed.data.ncertOfficialUrl,
      is_published: parsed.data.isPublished,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return jsonError("A chapter with this number already exists in the selected subject.", 409);
    }
    return jsonError("Unable to create chapter.", 500);
  }

  return jsonOk({ chapter: data }, 201);
}
