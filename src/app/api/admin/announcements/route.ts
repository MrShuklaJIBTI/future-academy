import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { announcementSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.context.supabase
    .from("announcements")
    .select("*")
    .order("published_at", { ascending: false });

  if (error) {
    return jsonError("Unable to load announcements.", 500);
  }

  return jsonOk({ announcements: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid announcement details.",
      400
    );
  }

  const { data, error } = await auth.context.supabase
    .from("announcements")
    .insert({
      title: parsed.data.title,
      content: parsed.data.content,
      category: parsed.data.category,
      is_active: parsed.data.isActive,
      published_at: parsed.data.publishedAt ?? new Date().toISOString(),
      expires_at: parsed.data.expiresAt ?? null,
      created_by: auth.context.admin.id,
    })
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("Unable to create announcement.", 500);
  }

  return jsonOk({ announcement: data }, 201);
}
