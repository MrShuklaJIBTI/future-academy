"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookMarked, ExternalLink, FileText, X } from "lucide-react";
import {
  NCERT_TEXTBOOK_CATALOG,
  getNcertChapters,
  getNcertSubjects,
  type NcertClassGrade,
  type NcertSubjectName,
} from "@/lib/ncert/catalog";

interface NcertBooksModalButtonProps {
  label?: string;
  variant?: "primary" | "outline";
}

export function NcertBooksModalButton({
  label = "NCERT Books (Chapter PDF)",
  variant = "outline",
}: NcertBooksModalButtonProps) {
  const [open, setOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<NcertClassGrade>(10);
  const [selectedSubject, setSelectedSubject] =
    useState<NcertSubjectName>("Mathematics");
  const [selectedChapterNum, setSelectedChapterNum] = useState<number>(1);

  const subjects = useMemo(() => getNcertSubjects(selectedGrade), [selectedGrade]);
  const chapters = useMemo(
    () => getNcertChapters(selectedGrade, selectedSubject),
    [selectedGrade, selectedSubject]
  );
  const activeChapter = useMemo(
    () =>
      chapters.find((c) => c.chapterNumber === selectedChapterNum) ??
      chapters[0] ??
      null,
    [chapters, selectedChapterNum]
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function handleGradeSelect(nextGrade: NcertClassGrade) {
    setSelectedGrade(nextGrade);
    const validSubjects = getNcertSubjects(nextGrade);
    const nextSubject = validSubjects.some((s) => s.name === selectedSubject)
      ? selectedSubject
      : validSubjects[0]?.name || "Mathematics";
    setSelectedSubject(nextSubject);
    setSelectedChapterNum(1);
  }

  function handleSubjectSelect(nextSubject: NcertSubjectName) {
    setSelectedSubject(nextSubject);
    setSelectedChapterNum(1);
  }

  const buttonClasses =
    variant === "primary"
      ? "inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#9E142C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C] cursor-pointer"
      : "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-[#084C5C] bg-white px-4 py-2.5 text-sm font-semibold text-[#084C5C] transition-colors hover:bg-teal-50 dark:border-teal-500 dark:bg-[#111D2B] dark:text-teal-300 dark:hover:bg-[#182A3D] cursor-pointer";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses}
      >
        <BookMarked className="h-4 w-4" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ncert-finder-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden dark:border-slate-700 dark:bg-[#111D2B]">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#084C5C] px-5 py-4 text-white dark:border-slate-800">
              <div>
                <h2 id="ncert-finder-title" className="text-base font-bold">
                  CBSE / NCERT Chapter PDF Finder
                </h2>
                <p className="mt-0.5 text-xs text-teal-100">
                  Select Class → Subject → Chapter to access official CBSE/NCERT resources
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close NCERT PDF finder"
                className="rounded p-1.5 text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Step 1: Class */}
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  Step 1 · Choose Class
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {NCERT_TEXTBOOK_CATALOG.map((cls) => {
                    const active = cls.grade === selectedGrade;
                    return (
                      <button
                        key={cls.grade}
                        type="button"
                        onClick={() => handleGradeSelect(cls.grade)}
                        className={`rounded-md border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-[#084C5C] bg-[#084C5C] text-white dark:border-teal-500"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200 dark:hover:bg-[#162739]"
                        }`}
                      >
                        {cls.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Subject */}
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  Step 2 · Choose Subject
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {subjects.map((subj) => {
                    const active = subj.name === selectedSubject;
                    return (
                      <button
                        key={subj.name}
                        type="button"
                        onClick={() => handleSubjectSelect(subj.name)}
                        className={`rounded-md border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-[#9E142C] bg-[#9E142C] text-white dark:border-rose-500"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200 dark:hover:bg-[#162739]"
                        }`}
                      >
                        {subj.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Chapter */}
              <div>
                <label
                  htmlFor="ncert-chapter-select"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2"
                >
                  Step 3 · Choose Chapter ({chapters.length} Chapters)
                </label>
                <select
                  id="ncert-chapter-select"
                  value={activeChapter?.chapterNumber ?? 1}
                  onChange={(e) => setSelectedChapterNum(Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#084C5C] focus:outline-none dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100 dark:focus:border-teal-400"
                >
                  {chapters.map((chapter) => (
                    <option
                      key={`${selectedGrade}-${selectedSubject}-${chapter.chapterNumber}`}
                      value={chapter.chapterNumber}
                    >
                      Chapter {chapter.chapterNumber}: {chapter.title} ({chapter.bookTitle})
                    </option>
                  ))}
                </select>
              </div>

              {/* Result Card */}
              {activeChapter && (
                <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900 dark:bg-teal-950/40">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-[#084C5C] dark:text-teal-300 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#084C5C] dark:text-teal-300">
                        Class {selectedGrade} · {selectedSubject} · {activeChapter.bookTitle}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                        Chapter {activeChapter.chapterNumber}: {activeChapter.title}
                      </p>

                      {activeChapter.pdfUrl ? (
                        <>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            Official NCERT file: <code>{activeChapter.pdfCode}.pdf</code>
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <a
                              href={activeChapter.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
                            >
                              Open Official Chapter PDF
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <a
                              href="https://ncert.nic.in/textbook.php"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-[#084C5C] underline hover:text-[#063B48] dark:text-teal-300"
                            >
                              NCERT Textbook Portal
                            </a>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            NCERT replaced legacy Class 9 PDFs on{" "}
                            <code>ncert.nic.in</code> with its 2026–27 NCF-SE edition.
                            Use the official CBSE/ePathshala portals below or view
                            FUTURE ACADEMY&apos;s uploaded Class 9 chapter notes.
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <Link
                              href="/study-materials"
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#9E142C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
                            >
                              Academy Chapter Notes
                            </Link>
                            <a
                              href="https://epathshala.nic.in/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#084C5C] bg-white px-3 py-1.5 text-xs font-semibold text-[#084C5C] hover:bg-teal-50 dark:border-teal-500 dark:bg-[#111D2B] dark:text-teal-300"
                            >
                              ePathshala
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <a
                              href="https://cbseacademic.nic.in/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#084C5C] underline dark:text-teal-300"
                            >
                              CBSE Academic
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Credit: National Council of Educational Research and Training (NCERT) &amp;
                CBSE. Official textbook PDFs open directly from <code>ncert.nic.in</code>{" "}
                in a new tab.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
