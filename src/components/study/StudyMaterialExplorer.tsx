"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Search,
  X,
} from "lucide-react";
import type {
  AcademyClass,
  Chapter,
  StudyResource,
  StudyResourceType,
  Subject,
} from "@/types/database";

interface StudyMaterialExplorerProps {
  classes: AcademyClass[];
  subjects: Subject[];
  chapters: Chapter[];
  resources: StudyResource[];
  configured: boolean;
}

const RESOURCE_TYPE_LABELS: Record<StudyResourceType, string> = {
  chapter_notes: "Chapter Notes (PDF)",
  important_formulas: "Important Formulas",
  solved_examples: "Solved Examples",
  practice_questions: "Practice Questions",
  additional_resources: "Additional Resources",
};

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StudyMaterialExplorer({
  classes,
  subjects,
  chapters,
  resources,
  configured,
}: StudyMaterialExplorerProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [previewResource, setPreviewResource] = useState<StudyResource | null>(null);

  const availableSubjects = useMemo(() => {
    if (selectedClassId === "all") return subjects;
    return subjects.filter((s) => s.class_id === selectedClassId);
  }, [subjects, selectedClassId]);

  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c])),
    [classes]
  );
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const subjectIds = new Set(availableSubjects.map((s) => s.id));

    return chapters
      .filter((ch) => {
        if (selectedSubjectId !== "all" && ch.subject_id !== selectedSubjectId) {
          return false;
        }
        if (!subjectIds.has(ch.subject_id)) return false;

        const chapterResources = resources.filter((r) => {
          if (r.chapter_id !== ch.id) return false;
          if (selectedType !== "all" && r.resource_type !== selectedType) return false;
          return true;
        });

        if (selectedType !== "all" && chapterResources.length === 0) {
          return false;
        }

        if (!q) return true;

        const chapterMatch =
          ch.title.toLowerCase().includes(q) ||
          ch.description.toLowerCase().includes(q) ||
          `chapter ${ch.chapter_number}`.includes(q);
        const resourceMatch = chapterResources.some(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            (r.file_name?.toLowerCase().includes(q) ?? false)
        );
        return chapterMatch || resourceMatch;
      })
      .sort((a, b) => a.chapter_number - b.chapter_number);
  }, [
    availableSubjects,
    chapters,
    resources,
    searchQuery,
    selectedSubjectId,
    selectedType,
  ]);

  function handleClassChange(nextClassId: string) {
    setSelectedClassId(nextClassId);
    setSelectedSubjectId("all");
  }

  return (
    <div className="space-y-6">
      {/* NCERT Compliance Notice */}
      <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 sm:p-5 dark:border-teal-900 dark:bg-teal-950/35">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#084C5C] dark:text-teal-300">
              NCERT Syllabus Alignment &amp; Copyright Notice
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              All study notes, formula sheets, and solved examples listed here are original
              resources prepared by FUTURE ACADEMY aligned with NCERT concepts. Official
              NCERT textbooks are hosted on the official NCERT portal and are never
              redistributed here.
            </p>
          </div>
          <a
            href="https://ncert.nic.in/textbook.php"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#084C5C] bg-white px-4 py-2 text-sm font-semibold text-[#084C5C] transition-colors hover:bg-teal-50 dark:border-teal-500 dark:bg-[#111D2B] dark:text-teal-300 dark:hover:bg-[#182A3D]"
          >
            Official NCERT Textbooks
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#084C5C] dark:text-teal-300 mb-3">
          <Filter className="h-4 w-4" />
          <span>Filter Study Resources (Class → Subject → Chapter)</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="sm-class"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Class
            </label>
            <select
              id="sm-class"
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            >
              <option value="all">All Classes (9–12)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sm-subject"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Subject
            </label>
            <select
              id="sm-subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            >
              <option value="all">All Subjects</option>
              {availableSubjects.map((s) => {
                const cls = classMap.get(s.class_id);
                return (
                  <option key={s.id} value={s.id}>
                    {cls ? `${cls.name} — ` : ""}
                    {s.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="sm-type"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Resource Category
            </label>
            <select
              id="sm-type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            >
              <option value="all">All Resource Types</option>
              {Object.entries(RESOURCE_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sm-search"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Search Chapter or File
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="sm-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics, formulas..."
                className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {!configured ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111D2B]">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#084C5C] dark:text-teal-300">
            Database Not Connected Yet
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
            Configure Supabase environment variables and run the database migrations to
            publish Class 9–12 chapters and PDF study materials.
          </p>
        </div>
      ) : filteredChapters.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111D2B]">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#084C5C] dark:text-teal-300">
            No Published Study Materials Match Your Filter
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
            Published chapters and study PDFs uploaded by the academy administrator will
            appear here. Try clearing your search or selecting another class.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredChapters.map((chapter) => {
            const subject = subjectMap.get(chapter.subject_id);
            const cls = subject ? classMap.get(subject.class_id) : undefined;
            const q = searchQuery.trim().toLowerCase();

            const chapterResources = resources.filter((r) => {
              if (r.chapter_id !== chapter.id) return false;
              if (selectedType !== "all" && r.resource_type !== selectedType) return false;
              if (!q) return true;
              const chMatch =
                chapter.title.toLowerCase().includes(q) ||
                chapter.description.toLowerCase().includes(q);
              if (chMatch) return true;
              return (
                r.title.toLowerCase().includes(q) ||
                r.description.toLowerCase().includes(q) ||
                (r.file_name?.toLowerCase().includes(q) ?? false)
              );
            });

            return (
              <section
                key={chapter.id}
                className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]"
              >
                <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#0D1824]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {cls && (
                        <span className="rounded bg-[#084C5C] px-2 py-0.5 text-white">
                          {cls.name}
                        </span>
                      )}
                      {subject && (
                        <span className="rounded bg-rose-50 px-2 py-0.5 text-[#9E142C] dark:bg-rose-950/60 dark:text-rose-300">
                          {subject.name}
                        </span>
                      )}
                      <span className="text-slate-500 dark:text-slate-400">
                        Chapter {chapter.chapter_number}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-[#084C5C] dark:text-teal-300">
                      {chapter.title}
                    </h2>
                    {chapter.description && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {chapter.description}
                      </p>
                    )}
                    {chapter.ncert_reference_note && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        NCERT Reference: {chapter.ncert_reference_note}
                      </p>
                    )}
                  </div>

                  <a
                    href={chapter.ncert_official_url || "https://ncert.nic.in/textbook.php"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111D2B] dark:text-slate-200 dark:hover:bg-[#1A2B3E]"
                  >
                    Official NCERT Chapter Link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {chapterResources.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                    No published study resources are attached to this chapter yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {chapterResources.map((res) => (
                      <li
                        key={res.id}
                        className="px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-[#084C5C] dark:text-teal-300" />
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {res.title}
                            </span>
                            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-300">
                              {RESOURCE_TYPE_LABELS[res.resource_type]}
                            </span>
                          </div>
                          {res.description && (
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                              {res.description}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                            {res.file_name && <span>File: {res.file_name}</span>}
                            {res.file_size_bytes && (
                              <span>Size: {formatFileSize(res.file_size_bytes)}</span>
                            )}
                            <span>Original Academy Material</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {res.file_path && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewResource(res)}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#084C5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A687C] cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View PDF
                              </button>
                              <a
                                href={`/api/resources/${res.id}/file?download=1`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200 dark:hover:bg-[#1A2B3E]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download
                              </a>
                            </>
                          )}
                          {res.external_url && (
                            <a
                              href={res.external_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-[#084C5C] hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
                            >
                              Open Resource
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Embedded PDF Viewer Modal */}
      {previewResource && previewResource.file_path && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-viewer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 sm:p-6"
        >
          <div className="flex h-[90vh] w-full max-w-5xl flex-col rounded-lg bg-white shadow-xl overflow-hidden dark:bg-[#111D2B] dark:border dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-[#084C5C] text-white dark:border-slate-700">
              <div className="min-w-0 pr-3">
                <h3 id="pdf-viewer-title" className="truncate text-sm font-bold">
                  {previewResource.title}
                </h3>
                {previewResource.file_name && (
                  <p className="truncate text-xs text-slate-200">
                    {previewResource.file_name}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/resources/${previewResource.id}/file?download=1`}
                  className="inline-flex items-center gap-1.5 rounded bg-white px-3 py-1.5 text-xs font-semibold text-[#084C5C] hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
                <a
                  href={`/api/resources/${previewResource.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-white/40 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  New Tab
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewResource(null)}
                  aria-label="Close PDF viewer"
                  className="rounded p-1.5 text-white hover:bg-white/15 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-slate-900">
              <iframe
                src={`/api/resources/${previewResource.id}/file`}
                title={previewResource.title}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
