import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { validateLogoBuffer } from "@/lib/security/file-validation";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart form data.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("Please select an image file to upload.", 400);
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const validation = validateLogoBuffer(file.name, file.type, buffer);
  if (!validation.valid) {
    return jsonError(validation.message, 400);
  }

  const { supabase, admin } = auth.context;
  const { error: uploadError } = await supabase.storage
    .from("site-assets")
    .upload(validation.safeStoragePath, buffer, {
      contentType: validation.mimeType,
      upsert: false,
    });

  if (uploadError) {
    return jsonError("Failed to upload logo to storage.", 500);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("site-assets").getPublicUrl(validation.safeStoragePath);

  const { data: updated, error: updateError } = await supabase
    .from("website_settings")
    .update({
      logo_url: publicUrl,
      updated_by: admin.id,
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (updateError || !updated) {
    return jsonError("Failed to update academy logo setting.", 500);
  }

  return jsonOk({ settings: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { supabase, admin } = auth.context;
  const { data: updated, error } = await supabase
    .from("website_settings")
    .update({
      logo_url: null,
      updated_by: admin.id,
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (error || !updated) {
    return jsonError("Failed to reset academy logo.", 500);
  }

  return jsonOk({ settings: updated });
}
