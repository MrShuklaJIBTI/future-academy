"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, Clock, FileQuestion } from "lucide-react";
import type { PublicTestListItem } from "@/lib/data/public";

interface TestsCatalogClientProps {
  tests: PublicTestListItem[];
  configured: boolean;
}

export function TestsCatalogClient({ tests, configured }: TestsCatalogClientProps) {
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedSubject, setSelectedSubject] = useState<string>("all");

  const classOptions = useMemo(() => {
    const names = Array.from(new Set(tests.map((t) => t.class_name)));
    return names.sort();
  }, [tests]);

  const subjectOptions = useMemo(() => {
    const filtered =
      selectedClass === "all"
        ? tests
        : tests.filter((t) => t.class_name === selectedClass);
    return Array.from(new Set(filtered.map((t) => t.subject_name))).sort();
  }, [tests, selectedClass]);

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (selectedClass !== "all" && t.class_name !== selectedClass) return false;
      if (selectedSubject !== "all" && t.subject_name !== selectedSubject) return false;
      return true;
    });
  }, [tests, selectedClass, selectedSubject]);

  if (!configured) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111D2B]">
        <ClipboardCheck className="mx-auto h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-base font-bold text-[#084C5C] dark:text-teal-300">
          Examination Database Not Configured
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
          Configure Supabase environment variables and run migrations to publish
          chapter-wise MCQ tests.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="test-filter-class"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Filter by Class
            </label>
            <select
              id="test-filter-class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSubject("all");
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            >
              <option value="all">All Classes</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="test-filter-subject"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Filter by Subject
            </label>
            <select
              id="test-filter-subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            >
              <option value="all">All Subjects</option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <p className="text-xs text-slate-600 dark:text-slate-300 py-2">
              Showing{" "}
              <span className="font-bold text-[#084C5C] dark:text-teal-300">
                {filteredTests.length}
              </span>{" "}
              published test{filteredTests.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>

      {filteredTests.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111D2B]">
          <ClipboardCheck className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#084C5C] dark:text-teal-300">
            No Published Tests Available
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Published chapter MCQ tests created by the administrator will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredTests.map((test) => (
            <article
              key={test.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded bg-[#084C5C] px-2 py-0.5 text-white">
                    {test.class_name}
                  </span>
                  <span className="rounded bg-rose-50 px-2 py-0.5 text-[#9E142C] dark:bg-rose-950/60 dark:text-rose-300">
                    {test.subject_name}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Ch. {test.chapter_number}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#084C5C] dark:text-teal-300">
                  {test.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Chapter: {test.chapter_title}
                </p>
                {test.description && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                    {test.description}
                  </p>
                )}

                <dl className="mt-4 grid grid-cols-2 gap-2 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0D1824]">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                    <FileQuestion className="h-3.5 w-3.5 text-[#084C5C] dark:text-teal-300" />
                    <span>{test.question_count} Questions</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-[#9E142C] dark:text-rose-400" />
                    <span>{test.duration_minutes} Minutes</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    +{test.marks_per_question} mark/question
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {test.negative_marking_enabled
                      ? `-${test.negative_marks_per_question} negative`
                      : "No negative marking"}
                  </div>
                </dl>
              </div>

              <div className="mt-5">
                <Link
                  href={`/tests/${test.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#9E142C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
                >
                  Start Test
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
