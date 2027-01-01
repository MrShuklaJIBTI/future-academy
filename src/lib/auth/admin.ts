import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { NextResponse } from "next/server";
import type { User, SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { jsonError, verifySameOrigin } from "@/lib/security/http";
import type { AdminUser } from "@/types/database";

export interface AuthenticatedAdminContext {
  user: User;
  admin: AdminUser;
  supabase: SupabaseClient;
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdminContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("*")
    .eq("id", user.id)
    .eq("is_active", true)
    .maybeSingle<AdminUser>();

  if (adminError || !admin) {
    return null;
  }

  return { user, admin, supabase };
}

export async function requireAdminPage(): Promise<AuthenticatedAdminContext> {
  await connection();
  const ctx = await getAuthenticatedAdmin();
  if (!ctx) {
    redirect("/admin/login");
  }
  return ctx;
}

export async function requireAdminApi(
  request: Request
): Promise<
  | { ok: true; context: AuthenticatedAdminContext }
  | { ok: false; response: NextResponse }
> {
  if (!verifySameOrigin(request)) {
    return {
      ok: false,
      response: jsonError("Cross-origin request rejected.", 403),
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: jsonError("Backend database is not configured.", 503),
    };
  }

  const ctx = await getAuthenticatedAdmin();
  if (!ctx) {
    return {
      ok: false,
      response: jsonError("Administrator authentication required.", 401),
    };
  }

  return { ok: true, context: ctx };
}
