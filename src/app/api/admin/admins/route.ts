import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/security/http";
import { createAdminAccountSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (auth.context.admin.role !== "super_admin") {
    return jsonError("Only a super administrator can manage admin accounts.", 403);
  }

  const adminClient = createAdminSupabaseClient();
  const { data, error } = await adminClient
    .from("admin_users")
    .select("id, email, full_name, role, is_active, created_at, updated_at")
    .order("created_at", { ascending: true });

  if (error) {
    return jsonError("Unable to load administrator accounts.", 500);
  }

  return jsonOk({ admins: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (auth.context.admin.role !== "super_admin") {
    return jsonError("Only a super administrator can create admin accounts.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createAdminAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid administrator account details.",
      400
    );
  }

  const adminClient = createAdminSupabaseClient();

  const { data: existingAdmin } = await adminClient
    .from("admin_users")
    .select("id")
    .eq("email", parsed.data.email)
    .maybeSingle();

  if (existingAdmin) {
    return jsonError("An administrator account with this email already exists.", 409);
  }

  const { data: listData, error: listError } = await adminClient.auth.admin.listUsers();
  if (listError) {
    return jsonError("Unable to verify existing authentication accounts.", 500);
  }

  const existingAuthUser = listData.users.find(
    (u) => u.email?.toLowerCase() === parsed.data.email
  );

  let userId = existingAuthUser?.id;

  if (!userId) {
    const { data: createdAuth, error: createAuthError } =
      await adminClient.auth.admin.createUser({
        email: parsed.data.email,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: { full_name: parsed.data.fullName },
      });

    if (createAuthError || !createdAuth.user) {
      return jsonError(
        createAuthError?.message || "Unable to create authentication user.",
        400
      );
    }
    userId = createdAuth.user.id;
  } else {
    const { error: updateAuthError } = await adminClient.auth.admin.updateUserById(
      userId,
      {
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: { full_name: parsed.data.fullName },
      }
    );
    if (updateAuthError) {
      return jsonError("Unable to update authentication credentials for user.", 500);
    }
  }

  const { data: insertedAdmin, error: insertError } = await adminClient
    .from("admin_users")
    .insert({
      id: userId,
      email: parsed.data.email,
      full_name: parsed.data.fullName,
      role: parsed.data.role,
      is_active: true,
    })
    .select("id, email, full_name, role, is_active, created_at, updated_at")
    .single();

  if (insertError || !insertedAdmin) {
    return jsonError("Unable to register administrator profile.", 500);
  }

  return jsonOk({ admin: insertedAdmin }, 201);
}
