import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { validatePdfBuffer } from "@/lib/security/file-validation";
import { studyResourceMetaSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid resource identifier.", 400);
  }

  const { supabase } = auth.context;
  const { data: existing, error: fetchError } = await supabase
    .from("study_resources")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return jsonError("Study resource not found.", 404);
  }

  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const parsed = studyResourceMetaSchema.safeParse({
      chapterId: formData.get("chapterId") ?? existing.chapter_id,
      title: formData.get("title") ?? existing.title,
      description: formData.get("description") ?? existing.description,
      resourceType: formData.get("resourceType") ?? existing.resource_type,
      externalUrl: formData.has("externalUrl")
        ? formData.get("externalUrl") || null
        : existing.external_url,
      isPublished: formData.has("isPublished")
        ? formData.get("isPublished") === "true"
        : existing.is_published,
      displayOrder: formData.get("displayOrder") ?? existing.display_order,
    });

    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid resource fields.", 400);
    }

    let nextFilePath = existing.file_path;
    let nextFileName = existing.file_name;
    let nextSize = existing.file_size_bytes;
    let nextMime = existing.mime_type;
    const oldFilePath = existing.file_path;
    let uploadedNewFile = false;

    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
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
        return jsonError("Failed to upload replacement PDF.", 500);
      }

      nextFilePath = validation.safeStoragePath;
      nextFileName = validation.sanitizedOriginalName;
      nextSize = validation.sizeBytes;
      nextMime = validation.mimeType;
      uploadedNewFile = true;
    }

    if (!nextFilePath && !parsed.data.externalUrl) {
      return jsonError("Resource must have a PDF file or a valid external URL.", 400);
    }

    const { data: updated, error: updateError } = await supabase
      .from("study_resources")
      .update({
        chapter_id: parsed.data.chapterId,
        title: parsed.data.title,
        description: parsed.data.description,
        resource_type: parsed.data.resourceType,
        file_path: nextFilePath,
        file_name: nextFileName,
        file_size_bytes: nextSize,
        mime_type: nextMime,
        external_url: parsed.data.externalUrl,
        is_published: parsed.data.isPublished,
        display_order: parsed.data.displayOrder,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError || !updated) {
      if (uploadedNewFile && nextFilePath) {
        await supabase.storage.from("study-materials").remove([nextFilePath]);
      }
      return jsonError("Failed to update study resource.", 500);
    }

    if (uploadedNewFile && oldFilePath && oldFilePath !== nextFilePath) {
      await supabase.storage.from("study-materials").remove([oldFilePath]);
    }

    return jsonOk({ resource: updated });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const bodyObj = (typeof body === "object" && body !== null ? body : {}) as Record<
    string,
    unknown
  >;
  const parsed = studyResourceMetaSchema.safeParse({
    chapterId: bodyObj.chapterId ?? existing.chapter_id,
    title: bodyObj.title ?? existing.title,
    description: bodyObj.description ?? existing.description,
    resourceType: bodyObj.resourceType ?? existing.resource_type,
    externalUrl:
      "externalUrl" in bodyObj ? bodyObj.externalUrl : existing.external_url,
    isPublished:
      "isPublished" in bodyObj ? bodyObj.isPublished : existing.is_published,
    displayOrder: bodyObj.displayOrder ?? existing.display_order,
  });

  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid resource values.", 400);
  }

  if (!existing.file_path && !parsed.data.externalUrl) {
    return jsonError("Resource must have a PDF file or a valid external URL.", 400);
  }

  const { data: updated, error: updateError } = await supabase
    .from("study_resources")
    .update({
      chapter_id: parsed.data.chapterId,
      title: parsed.data.title,
      description: parsed.data.description,
      resource_type: parsed.data.resourceType,
      external_url: parsed.data.externalUrl,
      is_published: parsed.data.isPublished,
      display_order: parsed.data.displayOrder,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError || !updated) {
    return jsonError("Failed to update study resource.", 500);
  }

  return jsonOk({ resource: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid resource identifier.", 400);
  }

  const { supabase } = auth.context;
  const { data: deleted, error } = await supabase
    .from("study_resources")
    .delete()
    .eq("id", id)
    .select("id, file_path")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete study resource.", 500);
  }
  if (!deleted) {
    return jsonError("Study resource not found.", 404);
  }

  if (deleted.file_path) {
    await supabase.storage.from("study-materials").remove([deleted.file_path]);
  }

  return jsonOk({ deletedId: deleted.id });
}
