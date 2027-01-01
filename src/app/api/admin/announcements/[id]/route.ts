import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { announcementSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid announcement identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid announcement values.",
      400
    );
  }

  const { data, error } = await auth.context.supabase
    .from("announcements")
    .update({
      title: parsed.data.title,
      content: parsed.data.content,
      category: parsed.data.category,
      is_active: parsed.data.isActive,
      published_at: parsed.data.publishedAt ?? new Date().toISOString(),
      expires_at: parsed.data.expiresAt ?? null,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to update announcement.", 500);
  }
  if (!data) {
    return jsonError("Announcement not found.", 404);
  }

  return jsonOk({ announcement: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid announcement identifier.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete announcement.", 500);
  }
  if (!data) {
    return jsonError("Announcement not found.", 404);
  }

  return jsonOk({ deletedId: data.id });
}
