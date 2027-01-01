"use client";

import React, { useMemo, useState } from "react";
import {
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AcademyClass,
  Chapter,
  StudyResource,
  StudyResourceType,
  Subject,
} from "@/types/database";

interface StudyMaterialsManagerProps {
  classes: AcademyClass[];
  subjects: Subject[];
  initialChapters: Chapter[];
  initialResources: StudyResource[];
}

const RESOURCE_TYPES: Array<{ value: StudyResourceType; label: string }> = [
  { value: "chapter_notes", label: "Chapter Notes (PDF)" },
  { value: "important_formulas", label: "Important Formulas" },
  { value: "solved_examples", label: "Solved Examples" },
  { value: "practice_questions", label: "Practice Questions" },
  { value: "additional_resources", label: "Additional Resources" },
];

const INPUT_CLASS =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100";

export function StudyMaterialsManager({
  classes,
  subjects,
  initialChapters,
  initialResources,
}: StudyMaterialsManagerProps) {
  const [chapters, setChapters] = useState<Chapter[]>(initialChapters);
  const [resources, setResources] = useState<StudyResource[]>(initialResources);

  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || "");
  const availableSubjects = useMemo(
    () => subjects.filter((s) => s.class_id === selectedClassId),
    [subjects, selectedClassId]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects.find((s) => s.class_id === classes[0]?.id)?.id || subjects[0]?.id || ""
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    initialChapters[0]?.id || ""
  );

  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chapterNumber, setChapterNumber] = useState("1");
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterDesc, setChapterDesc] = useState("");
  const [ncertNote, setNcertNote] = useState("");
  const [ncertUrl, setNcertUrl] = useState("https://ncert.nic.in/textbook.php");
  const [chapterPublished, setChapterPublished] = useState(true);
  const [savingChapter, setSavingChapter] = useState(false);

  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resType, setResType] = useState<StudyResourceType>("chapter_notes");
  const [resExternalUrl, setResExternalUrl] = useState("");
  const [resPublished, setResPublished] = useState(true);
  const [resFile, setResFile] = useState<File | null>(null);
  const [savingResource, setSavingResource] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleApiFailure(status: number, payload: { error?: { message?: string } }, fallback: string) {
    if (status === 401) {
      setSessionExpired(true);
      setErrorMessage("Your administrator session expired. Please sign in again.");
      return;
    }
    setErrorMessage(payload?.error?.message || fallback);
  }

  const subjectChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.subject_id === selectedSubjectId)
        .sort((a, b) => a.chapter_number - b.chapter_number),
    [chapters, selectedSubjectId]
  );

  const activeChapter = useMemo(
    () => subjectChapters.find((c) => c.id === selectedChapterId) || subjectChapters[0] || null,
    [subjectChapters, selectedChapterId]
  );

  const chapterResources = useMemo(() => {
    if (!activeChapter) return [];
    return resources
      .filter((r) => r.chapter_id === activeChapter.id)
      .sort((a, b) => a.display_order - b.display_order);
  }, [activeChapter, resources]);

  function handleClassChange(nextClassId: string) {
    setSelectedClassId(nextClassId);
    const firstSubj = subjects.find((s) => s.class_id === nextClassId);
    const nextSubjId = firstSubj?.id || "";
    setSelectedSubjectId(nextSubjId);
    const firstCh = chapters.find((c) => c.subject_id === nextSubjId);
    setSelectedChapterId(firstCh?.id || "");
  }

  function handleSubjectChange(nextSubjId: string) {
    setSelectedSubjectId(nextSubjId);
    const firstCh = chapters.find((c) => c.subject_id === nextSubjId);
    setSelectedChapterId(firstCh?.id || "");
  }

  function resetChapterForm() {
    setEditingChapterId(null);
    setChapterNumber(String(subjectChapters.length + 1));
    setChapterTitle("");
    setChapterDesc("");
    setNcertNote("");
    setNcertUrl("https://ncert.nic.in/textbook.php");
    setChapterPublished(true);
  }

  function startEditChapter(ch: Chapter) {
    setEditingChapterId(ch.id);
    setChapterNumber(String(ch.chapter_number));
    setChapterTitle(ch.title);
    setChapterDesc(ch.description);
    setNcertNote(ch.ncert_reference_note);
    setNcertUrl(ch.ncert_official_url);
    setChapterPublished(ch.is_published);
  }

  async function handleSaveChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSubjectId) return;
    setSavingChapter(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const url = editingChapterId
        ? `/api/admin/chapters/${editingChapterId}`
        : "/api/admin/chapters";
      const method = editingChapterId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: selectedSubjectId,
          chapterNumber: Number(chapterNumber),
          title: chapterTitle,
          description: chapterDesc,
          ncertReferenceNote: ncertNote,
          ncertOfficialUrl: ncertUrl,
          isPublished: chapterPublished,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        handleApiFailure(res.status, payload, "Unable to save chapter.");
        return;
      }

      const saved = payload.data.chapter as Chapter;
      if (editingChapterId) {
        setChapters((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
        setStatusMessage("Chapter updated.");
      } else {
        setChapters((prev) => [...prev, saved]);
        setSelectedChapterId(saved.id);
        setStatusMessage("Chapter created.");
      }
      resetChapterForm();
    } catch {
      setErrorMessage("Network error while saving chapter.");
    } finally {
      setSavingChapter(false);
    }
  }

  async function handleDeleteChapter(id: string) {
    if (!window.confirm("Delete this chapter and all attached study PDFs?")) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/chapters/${id}`, { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to delete chapter.");
        return;
      }
      setChapters((prev) => prev.filter((c) => c.id !== id));
      setResources((prev) => prev.filter((r) => r.chapter_id !== id));
      if (editingChapterId === id) resetChapterForm();
      setStatusMessage("Chapter deleted.");
    } catch {
      setErrorMessage("Network error while deleting chapter.");
    }
  }

  function resetResourceForm() {
    setEditingResourceId(null);
    setResTitle("");
    setResDesc("");
    setResType("chapter_notes");
    setResExternalUrl("");
    setResPublished(true);
    setResFile(null);
  }

  function startEditResource(r: StudyResource) {
    setEditingResourceId(r.id);
    setResTitle(r.title);
    setResDesc(r.description);
    setResType(r.resource_type);
    setResExternalUrl(r.external_url || "");
    setResPublished(r.is_published);
    setResFile(null);
  }

  async function handleSaveResource(e: React.FormEvent) {
    e.preventDefault();
    if (!activeChapter) return;
    setSavingResource(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const fd = new FormData();
      fd.append("chapterId", activeChapter.id);
      fd.append("title", resTitle);
      fd.append("description", resDesc);
      fd.append("resourceType", resType);
      fd.append("externalUrl", resExternalUrl);
      fd.append("isPublished", String(resPublished));
      fd.append("displayOrder", String(chapterResources.length));
      if (resFile) {
        fd.append("file", resFile);
      }

      const url = editingResourceId
        ? `/api/admin/resources/${editingResourceId}`
        : "/api/admin/resources";
      const method = editingResourceId ? "PATCH" : "POST";

      const res = await fetch(url, { method, body: fd });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        handleApiFailure(res.status, payload, "Unable to save study resource.");
        return;
      }

      const saved = payload.data.resource as StudyResource;
      if (editingResourceId) {
        setResources((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        setStatusMessage("Study resource updated.");
      } else {
        setResources((prev) => [...prev, saved]);
        setStatusMessage("Study resource uploaded and saved.");
      }
      resetResourceForm();
    } catch {
      setErrorMessage("Network error while saving study resource.");
    } finally {
      setSavingResource(false);
    }
  }

  async function handleToggleResourcePublish(r: StudyResource) {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/resources/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !r.is_published }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Failed to update publish status.");
        return;
      }
      const saved = payload.data.resource as StudyResource;
      setResources((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
    } catch {
      setErrorMessage("Network error while toggling publish state.");
    }
  }

  async function handleDeleteResource(id: string) {
    if (!window.confirm("Delete this study resource and its stored PDF?")) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/resources/${id}`, { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to delete resource.");
        return;
      }
      setResources((prev) => prev.filter((r) => r.id !== id));
      if (editingResourceId === id) resetResourceForm();
    } catch {
      setErrorMessage("Network error while deleting resource.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-slate-700 dark:border-teal-900 dark:bg-teal-950/35 dark:text-slate-300">
        <strong className="text-[#084C5C] dark:text-teal-300">
          Academy Study Materials:
        </strong>{" "}
        Create your own chapters and upload FUTURE ACADEMY&apos;s own PDFs (Chapter
        Notes, Important Formulas, Solved Examples, Practice Questions). Official NCERT
        textbook PDFs are already provided separately via the{" "}
        <strong>NCERT Books (Chapter PDF)</strong> finder on the public portal.
      </div>

      {statusMessage && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
          <span>{errorMessage}</span>
          {sessionExpired && (
            <a
              href="/admin/login"
              className="rounded bg-[#9E142C] px-3 py-1 text-xs font-semibold text-white hover:bg-[#7F0F23]"
            >
              Sign In Again
            </a>
          )}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4 grid gap-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-[#111D2B]">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Select Class
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            className={INPUT_CLASS}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Select Subject
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => handleSubjectChange(e.target.value)}
            className={INPUT_CLASS}
          >
            {availableSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]">
            <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
              {editingChapterId ? "Edit Chapter" : "Add New Chapter"}
            </h2>
            <form onSubmit={handleSaveChapter} className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ch. No.
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={chapterNumber}
                    onChange={(e) => setChapterNumber(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Chapter Title
                  </label>
                  <input
                    type="text"
                    required
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    placeholder="e.g., Quadratic Equations"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={chapterDesc}
                  onChange={(e) => setChapterDesc(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Syllabus Topic Note (Optional)
                </label>
                <input
                  type="text"
                  value={ncertNote}
                  onChange={(e) => setNcertNote(e.target.value)}
                  placeholder="e.g., Covers Exercise 4.1 to 4.4"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chapterPublished}
                  onChange={(e) => setChapterPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#084C5C]"
                />
                Published to Students
              </label>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingChapter || !selectedSubjectId}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
                >
                  {savingChapter ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {editingChapterId ? "Update Chapter" : "Create Chapter"}
                </button>
                {editingChapterId && (
                  <button
                    type="button"
                    onClick={resetChapterForm}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-[#084C5C] dark:border-slate-800 dark:bg-[#0D1824] dark:text-teal-300">
              Chapters ({subjectChapters.length})
            </div>
            {subjectChapters.length === 0 ? (
              <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
                No chapters created for this subject yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {subjectChapters.map((ch) => {
                  const isActive = activeChapter?.id === ch.id;
                  return (
                    <li
                      key={ch.id}
                      className={`p-4 flex items-center justify-between gap-3 ${
                        isActive ? "bg-teal-50/70 dark:bg-teal-950/35" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedChapterId(ch.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <p className="text-sm font-bold text-[#084C5C] dark:text-teal-300 truncate">
                          Ch. {ch.chapter_number}: {ch.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {ch.is_published ? "Published" : "Draft (Hidden)"}
                        </p>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditChapter(ch)}
                          aria-label={`Edit ${ch.title}`}
                          className="p-1.5 text-[#084C5C] hover:bg-teal-100 dark:text-teal-300 dark:hover:bg-teal-950 rounded cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteChapter(ch.id)}
                          aria-label={`Delete ${ch.title}`}
                          className="p-1.5 text-[#9E142C] hover:bg-red-100 dark:text-rose-400 dark:hover:bg-rose-950 rounded cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="lg:col-span-7 space-y-4">
          {!activeChapter ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111D2B] dark:text-slate-400">
              Create or select a chapter on the left to upload PDF study notes and
              resources.
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]">
                <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
                  {editingResourceId
                    ? "Edit Study Resource"
                    : `Upload Study Resource — Ch. ${activeChapter.chapter_number}: ${activeChapter.title}`}
                </h2>

                <form onSubmit={handleSaveResource} className="mt-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Resource Title
                      </label>
                      <input
                        type="text"
                        required
                        value={resTitle}
                        onChange={(e) => setResTitle(e.target.value)}
                        placeholder="e.g., Chapter 1 Complete Notes"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={resType}
                        onChange={(e) =>
                          setResType(e.target.value as StudyResourceType)
                        }
                        className={INPUT_CLASS}
                      >
                        {RESOURCE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Description (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={resDesc}
                      onChange={(e) => setResDesc(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {editingResourceId
                        ? "Replace Academy PDF File (Optional, max 20 MB)"
                        : "Upload Academy PDF File (Max 20 MB)"}
                    </label>
                    <label className="flex items-center gap-2 rounded-md border border-dashed border-[#084C5C]/50 bg-teal-50/40 px-3.5 py-2.5 text-xs font-medium text-slate-800 cursor-pointer hover:bg-teal-50 dark:border-teal-700 dark:bg-[#0D1824] dark:text-slate-100 dark:hover:bg-[#162739]">
                      <Upload className="h-4 w-4 text-[#084C5C] dark:text-teal-300 shrink-0" />
                      <span className="truncate">
                        {resFile ? resFile.name : "Choose your .pdf notes / sheet..."}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) => setResFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {resType === "additional_resources" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        External Reference URL (Optional, only if no PDF uploaded)
                      </label>
                      <input
                        type="url"
                        value={resExternalUrl}
                        onChange={(e) => setResExternalUrl(e.target.value)}
                        placeholder="https://..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={resPublished}
                        onChange={(e) => setResPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#084C5C]"
                      />
                      Publish Immediately
                    </label>

                    <div className="flex gap-2">
                      {editingResourceId && (
                        <button
                          type="button"
                          onClick={resetResourceForm}
                          className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={savingResource}
                        className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7F0F23] disabled:opacity-60 cursor-pointer"
                      >
                        {savingResource && <Loader2 className="h-4 w-4 animate-spin" />}
                        {editingResourceId ? "Save Changes" : "Upload Resource"}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-[#084C5C] dark:border-slate-800 dark:bg-[#0D1824] dark:text-teal-300">
                  Chapter Resources ({chapterResources.length})
                </div>
                {chapterResources.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                    No resources attached to this chapter yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {chapterResources.map((r) => (
                      <li
                        key={r.id}
                        className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-[#084C5C] dark:text-teal-300 shrink-0" />
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {r.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => void handleToggleResourcePublish(r)}
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                                r.is_published
                                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {r.is_published ? "Published" : "Unpublished"}
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {RESOURCE_TYPES.find((t) => t.value === r.resource_type)?.label}
                            {r.file_name ? ` · ${r.file_name}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs">
                          {r.file_path && (
                            <a
                              href={`/api/resources/${r.id}/file`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#162739]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditResource(r)}
                            className="inline-flex items-center gap-1 rounded border border-teal-200 px-2.5 py-1 font-semibold text-[#084C5C] hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950/50 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteResource(r.id)}
                            className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 font-semibold text-[#9E142C] hover:bg-red-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
