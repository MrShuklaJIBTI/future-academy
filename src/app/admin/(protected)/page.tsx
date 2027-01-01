import React from "react";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/admin";
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Settings,
  Users,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const { supabase, admin } = await requireAdminPage();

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
      .select(
        "id, student_name, parent_name, contact_number, current_class, interested_subject, status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("announcements")
      .select("id, title, category, is_active, published_at")
      .order("published_at", { ascending: false })
      .limit(5),
  ]);

  const metrics = [
    {
      label: "Total Admission Enquiries",
      value: totalEnquiriesRes.count ?? 0,
      sub: `${newEnquiriesRes.count ?? 0} pending review`,
      href: "/admin/enquiries",
      icon: Users,
    },
    {
      label: "Published Study Resources",
      value: publishedResourcesRes.count ?? 0,
      sub: `${totalResourcesRes.count ?? 0} total uploaded`,
      href: "/admin/study-materials",
      icon: BookOpen,
    },
    {
      label: "Published Online Tests",
      value: publishedTestsRes.count ?? 0,
      sub: `${totalTestsRes.count ?? 0} total tests`,
      href: "/admin/tests",
      icon: ClipboardCheck,
    },
    {
      label: "Recorded Test Attempts",
      value: attemptsCountRes.count ?? 0,
      sub: `${activeAnnouncementsRes.count ?? 0} active notices`,
      href: "/admin/tests",
      icon: FileCheck2,
    },
  ];

  const recentEnquiries = recentEnquiriesRes.data ?? [];
  const recentAnnouncements = recentAnnouncementsRes.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Signed in as{" "}
            <strong className="text-slate-900 dark:text-white">{admin.full_name}</strong>.
            All figures reflect live database records.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#084C5C] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111D2B] dark:text-teal-300 dark:hover:bg-[#1A2B3E]"
        >
          <Settings className="h-4 w-4" />
          Website Settings
        </Link>
      </div>

      {/* Real Database Counts */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              href={m.href}
              className="rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-[#084C5C] dark:border-slate-800 dark:bg-[#111D2B] dark:hover:border-teal-500"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {m.label}
                </p>
                <Icon className="h-4 w-4 text-[#084C5C] dark:text-teal-300" />
              </div>
              <p className="mt-2 text-3xl font-bold text-[#084C5C] dark:text-white">
                {m.value}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{m.sub}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Enquiries */}
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
              Recent Admission Enquiries
            </h2>
            <Link
              href="/admin/enquiries"
              className="text-xs font-semibold text-[#084C5C] hover:underline dark:text-teal-300"
            >
              Manage All
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No admission enquiries have been submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentEnquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {enq.student_name}{" "}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({enq.current_class} · {enq.interested_subject})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Parent: {enq.parent_name} · {enq.contact_number}
                    </p>
                  </div>
                  <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold capitalize text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300 shrink-0">
                    {enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Announcements */}
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
              Recent Notifications &amp; Holidays
            </h2>
            <Link
              href="/admin/announcements"
              className="text-xs font-semibold text-[#084C5C] hover:underline dark:text-teal-300"
            >
              Manage Notices
            </Link>
          </div>
          {recentAnnouncements.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No announcements created yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bell className="h-4 w-4 text-[#9E142C] dark:text-rose-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {ann.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {ann.category} ·{" "}
                        {new Date(ann.published_at).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold shrink-0 ${
                      ann.is_active
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {ann.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
