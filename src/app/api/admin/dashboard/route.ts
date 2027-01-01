import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { supabase, admin } = auth.context;

  const [
    totalEnquiriesRes,
    newEnquiriesRes,
    publishedResourcesRes,
    totalResourcesRes,
    publishedTestsRes,
    totalTestsRes,
    attemptsCountRes,
    activeAnnouncementsRes,
    recentEnquiriesRes,
    recentAnnouncementsRes,
  ] = await Promise.all([
    supabase.from("admission_enquiries").select("id", { count: "exact", head: true }),
    supabase
      .from("admission_enquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase
      .from("study_resources")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("study_resources").select("id", { count: "exact", head: true }),
    supabase
      .from("tests")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("tests").select("id", { count: "exact", head: true }),
    supabase.from("test_attempts").select("id", { count: "exact", head: true }),
    supabase
      .from("announcements")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("admission_enquiries")
      .select("id, student_name, parent_name, contact_number, current_class, interested_subject, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("announcements")
      .select("id, title, category, is_active, published_at, expires_at")
      .order("published_at", { ascending: false })
      .limit(5),
  ]);

  if (totalEnquiriesRes.error) {
    return jsonError("Unable to load dashboard metrics.", 500);
  }

  return jsonOk({
    admin: {
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      role: admin.role,
    },
    counts: {
      totalEnquiries: totalEnquiriesRes.count ?? 0,
      newEnquiries: newEnquiriesRes.count ?? 0,
      publishedResources: publishedResourcesRes.count ?? 0,
      totalResources: totalResourcesRes.count ?? 0,
      publishedTests: publishedTestsRes.count ?? 0,
      totalTests: totalTestsRes.count ?? 0,
      totalAttempts: attemptsCountRes.count ?? 0,
      activeAnnouncements: activeAnnouncementsRes.count ?? 0,
    },
    recentEnquiries: recentEnquiriesRes.data ?? [],
    recentAnnouncements: recentAnnouncementsRes.data ?? [],
  });
}
