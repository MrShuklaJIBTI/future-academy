"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type {
  AcademyClass,
  AdminQuestion,
  Chapter,
  OptionLabel,
  Subject,
  TestAttempt,
  TestRecord,
} from "@/types/database";

interface AdminTestListItem extends TestRecord {
  questionCount: number;
  submittedAttemptCount: number;
}

interface TestsManagerProps {
  classes: AcademyClass[];
  subjects: Subject[];
  chapters: Chapter[];
  initialTests: AdminTestListItem[];
}

const OPTION_LABELS: OptionLabel[] = ["A", "B", "C", "D"];

const INPUT_CLASS =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100";

export function TestsManager({
  classes,
  subjects,
  chapters,
  initialTests,
}: TestsManagerProps) {
  const [tests, setTests] = useState<AdminTestListItem[]>(initialTests);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [formClassId, setFormClassId] = useState(classes[0]?.id || "");
  const formSubjects = useMemo(
    () => subjects.filter((s) => s.class_id === formClassId),
    [subjects, formClassId]
  );
  const [formSubjectId, setFormSubjectId] = useState(
    subjects.find((s) => s.class_id === classes[0]?.id)?.id || ""
  );
  const formChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.subject_id === formSubjectId)
        .sort((a, b) => a.chapter_number - b.chapter_number),
    [chapters, formSubjectId]
  );
  const [formChapterId, setFormChapterId] = useState(
    chapters.find(
      (c) => c.subject_id === (subjects.find((s) => s.class_id === classes[0]?.id)?.id || "")
    )?.id || ""
  );

  const [testTitle, setTestTitle] = useState("");
  const [testDesc, setTestDesc] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [marksPerQ, setMarksPerQ] = useState("1");
  const [negEnabled, setNegEnabled] = useState(false);
  const [negMarks, setNegMarks] = useState("0.25");
  const [testPublished, setTestPublished] = useState(false);
  const [savingTest, setSavingTest] = useState(false);

  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qText, setQText] = useState("");
  const [qMarks, setQMarks] = useState("");
  const [qExplanation, setQExplanation] = useState("");
  const [optionsText, setOptionsText] = useState<Record<OptionLabel, string>>({
    A: "",
    B: "",
    C: "",
    D: "",
  });
  const [correctLabel, setCorrectLabel] = useState<OptionLabel>("A");
  const [savingQuestion, setSavingQuestion] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const chapterMap = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  function handleFormClassChange(nextClassId: string) {
    setFormClassId(nextClassId);
    const firstSubj = subjects.find((s) => s.class_id === nextClassId);
    const nextSubjId = firstSubj?.id || "";
    setFormSubjectId(nextSubjId);
    const firstCh = chapters.find((c) => c.subject_id === nextSubjId);
    setFormChapterId(firstCh?.id || "");
  }

  function handleFormSubjectChange(nextSubjId: string) {
    setFormSubjectId(nextSubjId);
    const firstCh = chapters.find((c) => c.subject_id === nextSubjId);
    setFormChapterId(firstCh?.id || "");
  }

  async function selectTest(testId: string) {
    setSelectedTestId(testId);
    setLoadingDetail(true);
    setErrorMessage(null);
    resetQuestionForm();

    try {
      const res = await fetch(`/api/admin/tests/${testId}`);
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to load test details.");
        return;
      }
      setQuestions(payload.data.questions ?? []);
      setAttempts(payload.data.attempts ?? []);
    } catch {
      setErrorMessage("Network error while loading test details.");
    } finally {
      setLoadingDetail(false);
    }
  }

  function resetTestForm() {
    setEditingTestId(null);
    setTestTitle("");
    setTestDesc("");
    setDurationMinutes("20");
    setMarksPerQ("1");
    setNegEnabled(false);
    setNegMarks("0.25");
    setTestPublished(false);
  }

  function startEditTest(t: AdminTestListItem) {
    setEditingTestId(t.id);
    const ch = chapterMap.get(t.chapter_id);
    const subj = ch ? subjectMap.get(ch.subject_id) : undefined;
    if (subj) {
      setFormClassId(subj.class_id);
      setFormSubjectId(subj.id);
    }
    setFormChapterId(t.chapter_id);
    setTestTitle(t.title);
    setTestDesc(t.description);
    setDurationMinutes(String(t.duration_minutes));
    setMarksPerQ(String(t.marks_per_question));
    setNegEnabled(t.negative_marking_enabled);
    setNegMarks(String(t.negative_marks_per_question));
    setTestPublished(t.is_published);
  }

  async function handleSaveTest(e: React.FormEvent) {
    e.preventDefault();
    if (!formChapterId) {
      setErrorMessage("Please create a chapter in Study Material first.");
      return;
    }
    setSavingTest(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const url = editingTestId
        ? `/api/admin/tests/${editingTestId}`
        : "/api/admin/tests";
      const method = editingTestId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId: formChapterId,
          title: testTitle,
          description: testDesc,
          durationMinutes: Number(durationMinutes),
          marksPerQuestion: Number(marksPerQ),
          negativeMarkingEnabled: negEnabled,
          negativeMarksPerQuestion: negEnabled ? Number(negMarks) : 0,
          isPublished: testPublished,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to save test.");
        return;
      }

      const saved = payload.data.test as TestRecord;
      if (editingTestId) {
        setTests((prev) =>
          prev.map((item) =>
            item.id === saved.id
              ? {
                  ...saved,
                  questionCount: item.questionCount,
                  submittedAttemptCount: item.submittedAttemptCount,
                }
              : item
          )
        );
        setStatusMessage("Test settings updated.");
      } else {
        const createdItem: AdminTestListItem = {
          ...saved,
          questionCount: 0,
          submittedAttemptCount: 0,
        };
        setTests((prev) => [createdItem, ...prev]);
        setStatusMessage("Test created. Add MCQ questions below.");
        void selectTest(saved.id);
      }
      resetTestForm();
    } catch {
      setErrorMessage("Network error while saving test.");
    } finally {
      setSavingTest(false);
    }
  }

  async function handleDeleteTest(id: string) {
    if (!window.confirm("Delete this test and all its questions and attempts?")) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/tests/${id}`, { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to delete test.");
        return;
      }
      setTests((prev) => prev.filter((t) => t.id !== id));
      if (selectedTestId === id) {
        setSelectedTestId(null);
        setQuestions([]);
        setAttempts([]);
      }
      if (editingTestId === id) resetTestForm();
    } catch {
      setErrorMessage("Network error while deleting test.");
    }
  }

  function resetQuestionForm() {
    setEditingQuestionId(null);
    setQText("");
    setQMarks("");
    setQExplanation("");
    setOptionsText({ A: "", B: "", C: "", D: "" });
    setCorrectLabel("A");
  }

  function startEditQuestion(q: AdminQuestion) {
    setEditingQuestionId(q.id);
    setQText(q.question_text);
    setQMarks(q.marks !== null ? String(q.marks) : "");
    setQExplanation(q.explanation || "");
    const nextOpts: Record<OptionLabel, string> = { A: "", B: "", C: "", D: "" };
    let nextCorrect: OptionLabel = "A";
    for (const opt of q.options) {
      nextOpts[opt.option_label] = opt.option_text;
      if (opt.is_correct) nextCorrect = opt.option_label;
    }
    setOptionsText(nextOpts);
    setCorrectLabel(nextCorrect);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTestId) return;
    setSavingQuestion(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const url = editingQuestionId
        ? `/api/admin/questions/${editingQuestionId}`
        : `/api/admin/tests/${selectedTestId}/questions`;
      const method = editingQuestionId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: qText,
          marks: qMarks ? Number(qMarks) : null,
          explanation: qExplanation || null,
          displayOrder: editingQuestionId ? 0 : questions.length,
          options: OPTION_LABELS.map((label) => ({
            optionLabel: label,
            optionText: optionsText[label],
            isCorrect: label === correctLabel,
          })),
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to save question.");
        return;
      }

      const savedQ = payload.data.question as AdminQuestion;
      if (editingQuestionId) {
        setQuestions((prev) => prev.map((q) => (q.id === savedQ.id ? savedQ : q)));
        setStatusMessage("Question updated.");
      } else {
        setQuestions((prev) => [...prev, savedQ]);
        setTests((prev) =>
          prev.map((t) =>
            t.id === selectedTestId
              ? { ...t, questionCount: t.questionCount + 1 }
              : t
          )
        );
        setStatusMessage("Question added to test.");
      }
      resetQuestionForm();
    } catch {
      setErrorMessage("Network error while saving question.");
    } finally {
      setSavingQuestion(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    if (!window.confirm("Delete this question?")) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/questions/${questionId}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to delete question.");
        return;
      }
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
      setTests((prev) =>
        prev.map((t) =>
          t.id === selectedTestId
            ? { ...t, questionCount: Math.max(0, t.questionCount - 1) }
            : t
        )
      );
      if (editingQuestionId === questionId) resetQuestionForm();
    } catch {
      setErrorMessage("Network error while deleting question.");
    }
  }

  const activeTest = tests.find((t) => t.id === selectedTestId) || null;

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
          {errorMessage}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]">
            <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
              {editingTestId ? "Edit Test Configuration" : "Create New MCQ Test"}
            </h2>
            <form onSubmit={handleSaveTest} className="mt-4 space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Class
                  </label>
                  <select
                    value={formClassId}
                    onChange={(e) => handleFormClassChange(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Subject
                  </label>
                  <select
                    value={formSubjectId}
                    onChange={(e) => handleFormSubjectChange(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                  >
                    {formSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Chapter
                </label>
                <select
                  value={formChapterId}
                  onChange={(e) => setFormChapterId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {formChapters.length === 0 ? (
                    <option value="">No chapters created yet</option>
                  ) : (
                    formChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Ch. {ch.chapter_number}: {ch.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Test Title
                </label>
                <input
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="e.g., Chapter 1 Practice Assessment"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Instructions / Description
                </label>
                <textarea
                  rows={2}
                  value={testDesc}
                  onChange={(e) => setTestDesc(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Marks / Question
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    required
                    value={marksPerQ}
                    onChange={(e) => setMarksPerQ(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={negEnabled}
                    onChange={(e) => setNegEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#9E142C]"
                  />
                  Enable Negative Marking
                </label>
                {negEnabled && (
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={negMarks}
                    onChange={(e) => setNegMarks(e.target.value)}
                    aria-label="Negative marks per incorrect answer"
                    className="w-24 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                  />
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testPublished}
                  onChange={(e) => setTestPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#084C5C]"
                />
                Published to Students
              </label>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingTest}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
                >
                  {savingTest ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {editingTestId ? "Update Test" : "Create Test"}
                </button>
                {editingTestId && (
                  <button
                    type="button"
                    onClick={resetTestForm}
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
              All Tests ({tests.length})
            </div>
            {tests.length === 0 ? (
              <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
                No tests created yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {tests.map((t) => {
                  const ch = chapterMap.get(t.chapter_id);
                  const subj = ch ? subjectMap.get(ch.subject_id) : undefined;
                  const cls = subj ? classMap.get(subj.class_id) : undefined;
                  const active = selectedTestId === t.id;

                  return (
                    <li
                      key={t.id}
                      className={`p-4 flex items-center justify-between gap-2 ${
                        active ? "bg-teal-50/70 dark:bg-teal-950/35" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void selectTest(t.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <p className="text-sm font-bold text-[#084C5C] dark:text-teal-300 truncate">
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {cls?.name} · {subj?.name} · {t.questionCount} Qs ·{" "}
                          {t.submittedAttemptCount} attempts ·{" "}
                          <span className="font-semibold">
                            {t.is_published ? "Published" : "Draft"}
                          </span>
                        </p>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditTest(t)}
                          aria-label={`Edit ${t.title}`}
                          className="p-1.5 text-[#084C5C] hover:bg-teal-100 dark:text-teal-300 dark:hover:bg-teal-950 rounded cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTest(t.id)}
                          aria-label={`Delete ${t.title}`}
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

        <section className="lg:col-span-7 space-y-5">
          {!activeTest ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111D2B] dark:text-slate-400">
              Select a test from the list to manage MCQ questions, answer keys,
              explanations, and inspect student attempts.
            </div>
          ) : loadingDetail ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111D2B] dark:text-slate-400">
              Loading test questions and attempts...
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]">
                <h2 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
                  {editingQuestionId
                    ? "Edit Question"
                    : `Add Question to "${activeTest.title}"`}
                </h2>
                <form onSubmit={handleSaveQuestion} className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Question Text
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={qText}
                      onChange={(e) => setQText(e.target.value)}
                      placeholder="Enter the multiple-choice question..."
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {OPTION_LABELS.map((label) => (
                      <div
                        key={label}
                        className="rounded-md border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0D1824]"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-[#084C5C] dark:text-teal-300">
                            Option {label}
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                            <input
                              type="radio"
                              name="correct-option"
                              checked={correctLabel === label}
                              onChange={() => setCorrectLabel(label)}
                              className="accent-emerald-700"
                            />
                            Correct
                          </label>
                        </div>
                        <input
                          type="text"
                          required
                          value={optionsText[label]}
                          onChange={(e) =>
                            setOptionsText((prev) => ({
                              ...prev,
                              [label]: e.target.value,
                            }))
                          }
                          placeholder={`Option ${label} text`}
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#111D2B] dark:text-slate-100"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Marks Override (Optional)
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        value={qMarks}
                        onChange={(e) => setQMarks(e.target.value)}
                        placeholder={`Default (${activeTest.marks_per_question})`}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Explanation (Shown after submission)
                      </label>
                      <input
                        type="text"
                        value={qExplanation}
                        onChange={(e) => setQExplanation(e.target.value)}
                        placeholder="Optional step-by-step reasoning..."
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingQuestion}
                      className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7F0F23] disabled:opacity-60 cursor-pointer"
                    >
                      {savingQuestion && <Loader2 className="h-4 w-4 animate-spin" />}
                      {editingQuestionId ? "Update Question" : "Add Question"}
                    </button>
                    {editingQuestionId && (
                      <button
                        type="button"
                        onClick={resetQuestionForm}
                        className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-[#084C5C] dark:border-slate-800 dark:bg-[#0D1824] dark:text-teal-300">
                  Questions ({questions.length})
                </div>
                {questions.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                    No questions added yet. Add at least 1 question before publishing.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {questions.map((q, idx) => (
                      <li key={q.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Q{idx + 1}. {q.question_text}
                          </p>
                          <div className="flex items-center gap-2 shrink-0 text-xs">
                            <button
                              type="button"
                              onClick={() => startEditQuestion(q)}
                              className="text-[#084C5C] font-semibold hover:underline dark:text-teal-300 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteQuestion(q.id)}
                              className="text-[#9E142C] font-semibold hover:underline dark:text-rose-400 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-1.5 sm:grid-cols-2 text-xs">
                          {q.options.map((opt) => (
                            <div
                              key={opt.id}
                              className={`rounded border px-2.5 py-1.5 ${
                                opt.is_correct
                                  ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                                  : "border-slate-200 text-slate-700 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200"
                              }`}
                            >
                              {opt.option_label}. {opt.option_text}
                            </div>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#111D2B]">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-[#084C5C] dark:border-slate-800 dark:bg-[#0D1824] dark:text-teal-300">
                  Student Attempts &amp; Results ({attempts.length})
                </div>
                {attempts.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                    No student attempts recorded for this test yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-600 uppercase dark:border-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5">Score</th>
                        <th className="px-4 py-2.5">Accuracy</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {attempts.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {a.student_name}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {a.student_class || "—"}
                              {a.student_contact ? ` · ${a.student_contact}` : ""}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-[#084C5C] dark:text-teal-300">
                            {a.marks_obtained} / {a.total_marks}
                          </td>
                          <td className="px-4 py-2.5">{a.accuracy_percent}%</td>
                          <td className="px-4 py-2.5 capitalize">{a.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
