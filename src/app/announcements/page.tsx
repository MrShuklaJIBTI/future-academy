import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Bell, Calendar } from "lucide-react";
import { getActiveAnnouncements, getWebsiteSettings } from "@/lib/data/public";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "Notices & Holiday Announcements",
  description:
    "Official holiday notices, examination schedules, and general announcements from FUTURE ACADEMY.",
};

const CATEGORY_STYLES: Record<string, string> = {
  holiday: "bg-red-50 text-[#C81E2B] border-red-200",
  exam: "bg-blue-50 text-[#1E40AF] border-blue-200",
  admission: "bg-emerald-50 text-emerald-800 border-emerald-200",
  general: "bg-slate-100 text-slate-700 border-slate-200",
};

async function AnnouncementsContent() {
  await connection();
  const [{ settings }, announcements] = await Promise.all([
    getWebsiteSettings(),
    getActiveAnnouncements(50),
  ]);

  return (
    <>
      <SiteHeader academyName={settings.academy_name} logoUrl={settings.logo_url} />
      <main id="main-content" className="flex-1 bg-slate-50 py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[#0B1F44] sm:text-3xl">
              Notices &amp; Holiday Announcements
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Active academic notices, holiday schedules, and batch announcements.
            </p>
          </div>

          {announcements.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
              <Bell className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-base font-bold text-[#0B1F44]">
                No Active Announcements Right Now
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Holiday notices and institute updates published by the administrator will
                appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((item) => (
                <article
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                        CATEGORY_STYLES[item.category] || CATEGORY_STYLES.general
                      }`}
                    >
                      {item.category === "holiday" ? "Holiday Notice" : item.category}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        Published:{" "}
                        {new Date(item.published_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      {item.expires_at && (
                        <span>
                          · Valid until{" "}
                          {new Date(item.expires_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-[#0B1F44]">{item.title}</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {item.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function AnnouncementsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8">
          <div className="mx-auto max-w-5xl h-64 animate-pulse rounded-lg bg-slate-200" />
        </div>
      }
    >
      <AnnouncementsContent />
    </Suspense>
  );
}
