import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { validatePdfBuffer } from "@/lib/security/file-validation";
import { studyResourceMetaSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart form data.", 400);
  }

  const parsed = studyResourceMetaSchema.safeParse({
    chapterId: formData.get("chapterId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    resourceType: formData.get("resourceType"),
    externalUrl: formData.get("externalUrl") || null,
    isPublished: formData.get("isPublished") === "true",
    displayOrder: formData.get("displayOrder") ?? 0,
  });

  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid resource metadata.", 400);
  }

  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;

  if (!hasFile && !parsed.data.externalUrl) {
    return jsonError("Please upload a PDF file or provide a valid external resource URL.", 400);
  }

  const { supabase, admin } = auth.context;
  let filePath: string | null = null;
  let fileName: string | null = null;
  let fileSizeBytes: number | null = null;
  let mimeType: string | null = null;

  if (hasFile) {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const validation = validatePdfBuffer(
      file.name,
      file.type,
      buffer,
      parsed.data.chapterId
    );
    if (!validation.valid) {
      return jsonError(validation.message, 400);
    }

    const { error: uploadError } = await supabase.storage
      .from("study-materials")
      .upload(validation.safeStoragePath, buffer, {
        contentType: validation.mimeType,
        upsert: false,
      });

    if (uploadError) {
      return jsonError("Failed to upload PDF file to secure storage.", 500);
    }

    filePath = validation.safeStoragePath;
    fileName = validation.sanitizedOriginalName;
    fileSizeBytes = validation.sizeBytes;
    mimeType = validation.mimeType;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("study_resources")
    .insert({
      chapter_id: parsed.data.chapterId,
      title: parsed.data.title,
      description: parsed.data.description,
      resource_type: parsed.data.resourceType,
      file_path: filePath,
      file_name: fileName,
      file_size_bytes: fileSizeBytes,
      mime_type: mimeType,
      external_url: parsed.data.externalUrl,
      is_published: parsed.data.isPublished,
      display_order: parsed.data.displayOrder,
      uploaded_by: admin.id,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    if (filePath) {
      await supabase.storage.from("study-materials").remove([filePath]);
    }
    return jsonError("Failed to save study resource record.", 500);
  }

  return jsonOk({ resource: inserted }, 201);
}
