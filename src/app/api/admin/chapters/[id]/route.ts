import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { chapterSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid chapter identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = chapterSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid chapter values.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("chapters")
    .update({
      subject_id: parsed.data.subjectId,
      chapter_number: parsed.data.chapterNumber,
      title: parsed.data.title,
      description: parsed.data.description,
      ncert_reference_note: parsed.data.ncertReferenceNote,
      ncert_official_url: parsed.data.ncertOfficialUrl,
      is_published: parsed.data.isPublished,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return jsonError("A chapter with this number already exists in the selected subject.", 409);
    }
    return jsonError("Unable to update chapter.", 500);
  }
  if (!data) {
    return jsonError("Chapter not found.", 404);
  }

  return jsonOk({ chapter: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid chapter identifier.", 400);
  }

  const { supabase } = auth.context;
  const { data: resources } = await supabase
    .from("study_resources")
    .select("file_path")
    .eq("chapter_id", id);

  const filePaths = (resources ?? [])
    .map((r) => r.file_path)
    .filter((p): p is string => Boolean(p));

  const { data, error } = await supabase
    .from("chapters")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete chapter.", 500);
  }
  if (!data) {
    return jsonError("Chapter not found.", 404);
  }

  if (filePaths.length > 0) {
    await supabase.storage.from("study-materials").remove(filePaths);
  }

  return jsonOk({ deletedId: data.id });
}
