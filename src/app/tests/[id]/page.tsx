import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getPublishedTestsCatalog, getWebsiteSettings } from "@/lib/data/public";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { TestRunnerClient } from "@/components/tests/TestRunnerClient";

export const metadata: Metadata = {
  title: "Online MCQ Test",
  description: "Timed online chapter examination at FUTURE ACADEMY.",
};

async function TestPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const [{ settings }, catalog] = await Promise.all([
    getWebsiteSettings(),
    getPublishedTestsCatalog(),
  ]);

  const testInfo = catalog.tests.find((t) => t.id === id);
  if (!testInfo) {
    notFound();
  }

  return (
    <>
      <SiteHeader academyName={settings.academy_name} logoUrl={settings.logo_url} />
      <main id="main-content" className="flex-1 bg-slate-50 py-8 sm:py-10 dark:bg-[#0D1824]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <TestRunnerClient testInfo={testInfo} />
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function SingleTestPage(context: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#0D1824] p-8">
          <div className="mx-auto max-w-5xl h-80 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      }
    >
      <TestPageContent params={context.params} />
    </Suspense>
  );
}
