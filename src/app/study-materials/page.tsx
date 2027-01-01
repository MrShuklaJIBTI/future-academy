import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getPublishedStudyCatalog, getWebsiteSettings } from "@/lib/data/public";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StudyMaterialExplorer } from "@/components/study/StudyMaterialExplorer";

export const metadata: Metadata = {
  title: "Study Material Portal",
  description:
    "Browse class-wise and chapter-wise study notes, formulas, solved examples, and practice PDFs for Classes 9 to 12.",
};

async function StudyMaterialContent() {
  await connection();
  const [{ settings }, catalog] = await Promise.all([
    getWebsiteSettings(),
    getPublishedStudyCatalog(),
  ]);

  return (
    <>
      <SiteHeader academyName={settings.academy_name} logoUrl={settings.logo_url} />
      <main id="main-content" className="flex-1 bg-slate-50 py-10 dark:bg-[#0D1824]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300 sm:text-3xl">
              Study Material Portal
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
              Organised by Class → Subject → Chapter → Study Resources for Classes 9 to
              12.
            </p>
          </div>

          <StudyMaterialExplorer
            classes={catalog.classes}
            subjects={catalog.subjects}
            chapters={catalog.chapters}
            resources={catalog.resources}
            configured={catalog.configured}
          />
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function StudyMaterialsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#0D1824] p-8">
          <div className="mx-auto max-w-7xl h-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      }
    >
      <StudyMaterialContent />
    </Suspense>
  );
}
