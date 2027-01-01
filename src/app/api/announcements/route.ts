import { getActiveAnnouncements } from "@/lib/data/public";
import { jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") || "20");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(50, Math.max(1, Math.trunc(rawLimit)))
    : 20;

  const announcements = await getActiveAnnouncements(limit);
  return jsonOk({ announcements });
}
