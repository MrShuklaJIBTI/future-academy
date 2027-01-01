import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const currentClass = searchParams.get("class")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const query = searchParams.get("q")?.trim() || "";

  let dbQuery = auth.context.supabase
    .from("admission_enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (currentClass) {
    dbQuery = dbQuery.eq("current_class", currentClass);
  }
  if (status) {
    dbQuery = dbQuery.eq("status", status);
  }
  if (query) {
    const safePattern = query.replace(/[%_,]/g, "");
    if (safePattern) {
      dbQuery = dbQuery.or(
        `student_name.ilike.%${safePattern}%,parent_name.ilike.%${safePattern}%,contact_number.ilike.%${safePattern}%`
      );
    }
  }

  const { data, error } = await dbQuery;
  if (error) {
    return jsonError("Unable to load admission enquiries.", 500);
  }

  return jsonOk({ enquiries: data ?? [] });
}
