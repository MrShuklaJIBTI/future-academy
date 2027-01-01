import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk, verifySameOrigin } from "@/lib/security/http";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { adminLoginSchema } from "@/lib/validation/schemas";
import type { AdminUser } from "@/types/database";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonError("Cross-origin request rejected.", 403);
  }

  if (!isSupabaseConfigured()) {
    return jsonError("Authentication service is not configured.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please provide a valid email and password.", 400);
  }

  const email = parsed.data.email.toLowerCase();
  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`admin-login-ip:${ip}`, 10, 15 * 60 * 1000);
  const accountLimit = checkRateLimit(`admin-login-acct:${ip}:${email}`, 5, 15 * 60 * 1000);

  if (!ipLimit.allowed || !accountLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, accountLimit.retryAfterSeconds);
    return jsonError(
      "Too many login attempts. Please wait before trying again.",
      429,
      undefined,
      { "Retry-After": String(retryAfter) }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (authError || !authData.user) {
    return jsonError("Invalid administrator credentials.", 401);
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("id, email, full_name, role, is_active")
    .eq("id", authData.user.id)
    .eq("is_active", true)
    .maybeSingle<Pick<AdminUser, "id" | "email" | "full_name" | "role" | "is_active">>();

  if (adminError || !admin) {
    await supabase.auth.signOut();
    return jsonError("This account is not authorised for administrator access.", 403);
  }

  return jsonOk({
    admin: {
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      role: admin.role,
    },
  });
}
