import React from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { TestsManager } from "@/components/admin/TestsManager";
import type { AcademyClass, Chapter, Subject, TestRecord } from "@/types/database";

export default async function AdminTestsPage() {
  const { supabase } = await requireAdminPage();

  const [classesRes, subjectsRes, chaptersRes, testsRes, questionsRes, attemptsRes] =
    await Promise.all([
      supabase.from("classes").select("*").order("display_order", { ascending: true }),
      supabase.from("subjects").select("*").order("display_order", { ascending: true }),
      supabase.from("chapters").select("*").order("chapter_number", { ascending: true }),
      supabase.from("tests").select("*").order("created_at", { ascending: false }),
      supabase.from("questions").select("id, test_id"),
      supabase.from("test_attempts").select("id, test_id, status"),
    ]);

  const qCounts = new Map<string, number>();
  for (const q of questionsRes.data ?? []) {
    qCounts.set(q.test_id, (qCounts.get(q.test_id) ?? 0) + 1);
  }

  const aCounts = new Map<string, number>();
  for (const a of attemptsRes.data ?? []) {
    if (a.status !== "in_progress") {
      aCounts.set(a.test_id, (aCounts.get(a.test_id) ?? 0) + 1);
    }
  }

  const initialTests = ((testsRes.data ?? []) as TestRecord[]).map((t) => ({
    ...t,
    questionCount: qCounts.get(t.id) ?? 0,
    submittedAttemptCount: aCounts.get(t.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Online MCQ Tests
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Create chapter tests, author 4-option MCQ questions with explanations, publish
          to students, and review submitted attempts.
        </p>
      </div>
      <TestsManager
        classes={(classesRes.data ?? []) as AcademyClass[]}
        subjects={(subjectsRes.data ?? []) as Subject[]}
        chapters={(chaptersRes.data ?? []) as Chapter[]}
        initialTests={initialTests}
      />
    </div>
  );
}
