import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import { jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  void request.headers.get("host");
  return jsonOk({
    status: "ok",
    supabaseConfigured: isSupabaseConfigured(),
    adminConfigured: isSupabaseAdminConfigured(),
  });
}
