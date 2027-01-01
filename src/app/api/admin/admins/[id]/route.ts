import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/security/http";
import { updateAdminAccountSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (auth.context.admin.role !== "super_admin") {
    return jsonError("Only a super administrator can modify admin accounts.", 403);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid administrator identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = updateAdminAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid administrator update fields.", 400);
  }

  if (id === auth.context.admin.id && parsed.data.isActive === false) {
    return jsonError("You cannot deactivate your own active administrator account.", 400);
  }
  if (id === auth.context.admin.id && parsed.data.role === "admin") {
    return jsonError("You cannot downgrade your own super_admin role.", 400);
  }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.role !== undefined) updateFields.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) updateFields.is_active = parsed.data.isActive;

  if (Object.keys(updateFields).length === 0) {
    return jsonError("No update fields provided.", 400);
  }

  const adminClient = createAdminSupabaseClient();
  const { data, error } = await adminClient
    .from("admin_users")
    .update(updateFields)
    .eq("id", id)
    .select("id, email, full_name, role, is_active, created_at, updated_at")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to update administrator account.", 500);
  }
  if (!data) {
    return jsonError("Administrator account not found.", 404);
  }

  return jsonOk({ admin: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (auth.context.admin.role !== "super_admin") {
    return jsonError("Only a super administrator can delete admin accounts.", 403);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid administrator identifier.", 400);
  }

  if (id === auth.context.admin.id) {
    return jsonError("You cannot delete your own active administrator account.", 400);
  }

  const adminClient = createAdminSupabaseClient();
  const { data: deleted, error } = await adminClient
    .from("admin_users")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to remove administrator account.", 500);
  }
  if (!deleted) {
    return jsonError("Administrator account not found.", 404);
  }

  // Also remove Auth user so old credentials cannot linger
  await adminClient.auth.admin.deleteUser(deleted.id);

  return jsonOk({ deletedId: deleted.id });
}
