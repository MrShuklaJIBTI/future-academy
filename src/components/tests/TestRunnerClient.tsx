"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import type { PublicTestListItem } from "@/lib/data/public";
import type { PublicQuestion, TestResultResponse } from "@/types/database";

interface TestRunnerClientProps {
  testInfo: PublicTestListItem;
}

type Stage = "intro" | "exam" | "result";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
      secs
    ).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TestRunnerClient({ testInfo }: TestRunnerClientProps) {
  const [stage, setStage] = useState<Stage>("intro");

  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState(testInfo.class_name || "Class 9");
  const [studentContact, setStudentContact] = useState("");
  const [starting, setStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [attemptToken, setAttemptToken] = useState<string | null>(null);
  const [expiresAtMs, setExpiresAtMs] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    testInfo.duration_minutes * 60
  );
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string | null>>({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [result, setResult] = useState<TestResultResponse | null>(null);

  const autoSubmitTriggeredRef = useRef(false);
  const selectedAnswersRef = useRef<Record<string, string | null>>({});
  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers;
  }, [selectedAnswers]);

  const submitExam = useCallback(
    async (isAuto: boolean) => {
      if (!attemptId || !attemptToken || submitting) return;
      setSubmitting(true);
      setErrorMessage(null);
      setShowConfirmModal(false);

      try {
        const answersPayload = questions.map((q) => ({
          questionId: q.id,
          selectedOptionId: selectedAnswersRef.current[q.id] ?? null,
        }));

        const response = await fetch(`/api/tests/${testInfo.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId,
            attemptToken,
            autoSubmitted: isAuto,
            answers: answersPayload,
          }),
        });

        const payload = await response.json();
        if (!response.ok || !payload.ok) {
          setErrorMessage(
            payload?.error?.message || "Unable to submit test. Please try again."
          );
          return;
        }

        setResult(payload.data as TestResultResponse);
        setStage("result");
      } catch {
        setErrorMessage(
          "Network error during test submission. Please check your connection and retry."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, attemptToken, questions, submitting, testInfo.id]
  );

  useEffect(() => {
    if (stage !== "exam" || !expiresAtMs) return;

    const tick = () => {
      const diffSec = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setRemainingSeconds(diffSec);
      if (diffSec <= 0 && !autoSubmitTriggeredRef.current) {
        autoSubmitTriggeredRef.current = true;
        void submitExam(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAtMs, stage, submitExam]);

  async function handleStartTest(e: React.FormEvent) {
    e.preventDefault();
    setStarting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/tests/${testInfo.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName,
          studentClass,
          studentContact: studentContact || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Could not start the test.");
        return;
      }

      const data = payload.data as {
        attemptId: string;
        attemptToken: string;
        expiresAt: string;
        questions: PublicQuestion[];
      };

      setAttemptId(data.attemptId);
      setAttemptToken(data.attemptToken);
      setExpiresAtMs(Date.parse(data.expiresAt));
      setQuestions(data.questions);
      setCurrentIndex(0);
      setSelectedAnswers({});
      autoSubmitTriggeredRef.current = false;
      setStage("exam");
    } catch {
      setErrorMessage("Network error while starting test. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  if (stage === "intro") {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-[#084C5C] px-2.5 py-0.5 text-white">
            {testInfo.class_name}
          </span>
          <span className="rounded bg-rose-50 px-2.5 py-0.5 text-[#9E142C] dark:bg-rose-950/60 dark:text-rose-300">
            {testInfo.subject_name}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            Chapter {testInfo.chapter_number}: {testInfo.chapter_title}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          {testInfo.title}
        </h1>
        {testInfo.description && (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {testInfo.description}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-[#0D1824]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Questions</p>
            <p className="font-bold text-[#084C5C] dark:text-teal-300">
              {testInfo.question_count}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Duration</p>
            <p className="font-bold text-[#084C5C] dark:text-teal-300">
              {testInfo.duration_minutes} mins
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Marks / Q</p>
            <p className="font-bold text-[#084C5C] dark:text-teal-300">
              +{testInfo.marks_per_question}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Negative</p>
            <p className="font-bold text-[#084C5C] dark:text-teal-300">
              {testInfo.negative_marking_enabled
                ? `-${testInfo.negative_marks_per_question}`
                : "None"}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleStartTest} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="test-student-name"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Student Name <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <input
              id="test-student-name"
              type="text"
              required
              minLength={2}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter your full name"
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="test-student-class"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Class
              </label>
              <select
                id="test-student-class"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              >
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="test-student-contact"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Mobile Number{" "}
                <span className="text-slate-500 dark:text-slate-400 font-normal">
                  (Optional)
                </span>
              </label>
              <input
                id="test-student-contact"
                type="tel"
                inputMode="numeric"
                value={studentContact}
                onChange={(e) => setStudentContact(e.target.value)}
                placeholder="10-digit Indian mobile"
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="rounded-md border border-teal-200 bg-teal-50 p-3 text-xs text-slate-700 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
            The countdown timer begins immediately when you click Begin Test and
            automatically submits your answers when time expires.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/tests"
              className="text-sm font-semibold text-slate-600 hover:text-[#084C5C] dark:text-slate-300 dark:hover:text-teal-300"
            >
              ← Back to All Tests
            </Link>
            <button
              type="submit"
              disabled={starting}
              className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C] disabled:opacity-60 cursor-pointer"
            >
              {starting && <Loader2 className="h-4 w-4 animate-spin" />}
              {starting ? "Preparing Test..." : "Begin Online Test"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (stage === "exam") {
    const currentQuestion = questions[currentIndex];
    const answeredCount = questions.filter((q) => Boolean(selectedAnswers[q.id])).length;
    const unansweredCount = questions.length - answeredCount;
    const isLowTime = remainingSeconds <= 60;

    return (
      <div className="space-y-5">
        <div className="sticky top-16 z-30 rounded-lg border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#111D2B]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {testInfo.class_name} · {testInfo.subject_name}
            </p>
            <h1 className="text-base font-bold text-[#084C5C] dark:text-teal-300 sm:text-lg">
              {testInfo.title}
            </h1>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-sm font-bold ${
                isLowTime
                  ? "border-red-300 bg-red-50 text-[#9E142C] dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                  : "border-teal-200 bg-teal-50 text-[#084C5C] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
              }`}
              aria-live="polite"
            >
              <Clock className="h-4 w-4" />
              <span>{formatClock(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              disabled={submitting}
              className="rounded-md bg-[#9E142C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7F0F23] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-5 sm:p-7 flex flex-col justify-between dark:border-slate-800 dark:bg-[#111D2B]">
            {currentQuestion && (
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <span className="text-sm font-bold text-[#084C5C] dark:text-teal-300">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Marks: {currentQuestion.marks ?? testInfo.marks_per_question}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-line text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {currentQuestion.question_text}
                </p>

                <fieldset className="mt-5 space-y-3">
                  <legend className="sr-only">Answer Options</legend>
                  {currentQuestion.options.map((opt) => {
                    const isSelected = selectedAnswers[currentQuestion.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-3 rounded-md border p-3.5 text-sm cursor-pointer transition-colors ${
                          isSelected
                            ? "border-[#084C5C] bg-teal-50 text-[#084C5C] dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200 dark:hover:bg-[#162739]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value={opt.id}
                          checked={isSelected}
                          onChange={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: opt.id,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 accent-[#084C5C]"
                        />
                        <span className="font-bold">{opt.option_label}.</span>
                        <span className="flex-1">{opt.option_text}</span>
                      </label>
                    );
                  })}
                </fieldset>
              </div>
            )}

            <div className="mt-8 border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200 dark:hover:bg-[#162739] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>
                {currentQuestion && selectedAnswers[currentQuestion.id] && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: null,
                      }))
                    }
                    className="rounded-md px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#162739] cursor-pointer"
                  >
                    Clear Response
                  </button>
                )}
              </div>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A687C] cursor-pointer"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#9E142C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7F0F23] cursor-pointer"
                >
                  Review &amp; Submit
                </button>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 self-start dark:border-slate-800 dark:bg-[#111D2B]">
            <h2 className="text-sm font-bold text-[#084C5C] dark:text-teal-300">
              Question Navigator
            </h2>
            <div className="mt-2 flex gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span>Answered: {answeredCount}</span>
              <span>Unanswered: {unansweredCount}</span>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(selectedAnswers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Question ${idx + 1} (${
                      isAnswered ? "Answered" : "Unanswered"
                    })`}
                    className={`h-9 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      isCurrent
                        ? "border-2 border-[#084C5C] bg-teal-50 text-[#084C5C] dark:border-teal-400 dark:bg-teal-950/70 dark:text-teal-200"
                        : isAnswered
                          ? "bg-[#084C5C] text-white"
                          : "border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-300 dark:hover:bg-[#162739]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {showConfirmModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          >
            <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:border dark:border-slate-700 dark:bg-[#111D2B]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#9E142C] dark:text-rose-400" />
                <div>
                  <h3
                    id="submit-confirm-title"
                    className="text-lg font-bold text-[#084C5C] dark:text-teal-300"
                  >
                    Confirm Test Submission
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    You have answered <strong>{answeredCount}</strong> out of{" "}
                    <strong>{questions.length}</strong> questions ({unansweredCount}{" "}
                    unattempted). Once submitted, answers cannot be changed.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#162739] cursor-pointer"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitExam(false)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7F0F23] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!result) return null;
  const { attempt, review } = result;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#084C5C] dark:text-teal-300">
              Examination Result ·{" "}
              {attempt.status === "auto_submitted"
                ? "Auto-submitted on Time Expiry"
                : "Submitted"}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#084C5C] dark:text-teal-300">
              {result.test.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Student:{" "}
              <strong className="text-slate-900 dark:text-white">
                {attempt.student_name}
              </strong>
              {attempt.student_class ? ` (${attempt.student_class})` : ""}
            </p>
          </div>
          <Link
            href="/tests"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#084C5C] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1824] dark:text-teal-300 dark:hover:bg-[#162739]"
          >
            Back to All Tests
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-[#0D1824]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Marks</p>
            <p className="mt-1 text-lg font-bold text-[#084C5C] dark:text-teal-300">
              {attempt.total_marks}
            </p>
          </div>
          <div className="rounded-md border border-teal-200 bg-teal-50 p-3.5 dark:border-teal-800 dark:bg-teal-950/60">
            <p className="text-xs text-[#084C5C] dark:text-teal-300">Marks Obtained</p>
            <p className="mt-1 text-lg font-bold text-[#084C5C] dark:text-white">
              {attempt.marks_obtained}
            </p>
          </div>
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/50">
            <p className="text-xs text-emerald-700 dark:text-emerald-300">Correct</p>
            <p className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-200">
              {attempt.correct_count}
            </p>
          </div>
          <div className="rounded-md border border-red-200 bg-red-50 p-3.5 dark:border-rose-800 dark:bg-rose-950/50">
            <p className="text-xs text-[#9E142C] dark:text-rose-300">Incorrect</p>
            <p className="mt-1 text-lg font-bold text-[#9E142C] dark:text-rose-200">
              {attempt.incorrect_count}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-[#0D1824]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Unattempted</p>
            <p className="mt-1 text-lg font-bold text-slate-800 dark:text-slate-100">
              {attempt.unattempted_count}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-[#0D1824]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
            <p className="mt-1 text-lg font-bold text-[#084C5C] dark:text-teal-300">
              {attempt.accuracy_percent}%
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-[#0D1824]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Time Taken</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#084C5C] dark:text-teal-300">
              {formatClock(attempt.time_taken_seconds ?? 0)}
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#084C5C] dark:text-teal-300">
          Answer Review &amp; Explanations
        </h2>

        {review.map((item, idx) => (
          <article
            key={item.question_id}
            className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111D2B]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#084C5C] dark:text-teal-300">
                Question {idx + 1}
              </span>
              <div className="flex items-center gap-2 text-xs font-semibold">
                {item.selected_option_id === null ? (
                  <span className="rounded bg-slate-100 px-2.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Unattempted (0 marks)
                  </span>
                ) : item.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2.5 py-0.5 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Correct (+{item.marks_awarded})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2.5 py-0.5 text-[#9E142C] dark:bg-rose-950/60 dark:text-rose-300">
                    <XCircle className="h-3.5 w-3.5" />
                    Incorrect ({item.marks_awarded})
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2 whitespace-pre-line text-base font-medium text-slate-900 dark:text-slate-100">
              {item.question_text}
            </p>

            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {item.options.map((opt) => {
                const isCorrect = opt.id === item.correct_option_id;
                const isChosen = opt.id === item.selected_option_id;

                let style =
                  "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-200";
                if (isCorrect) {
                  style =
                    "border-emerald-300 bg-emerald-50 text-emerald-950 font-medium dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100";
                } else if (isChosen && !isCorrect) {
                  style =
                    "border-red-300 bg-red-50 text-red-950 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100";
                }

                return (
                  <li
                    key={opt.id}
                    className={`rounded-md border px-3.5 py-2.5 text-sm flex items-start gap-2 ${style}`}
                  >
                    <span className="font-bold">{opt.option_label}.</span>
                    <span className="flex-1">{opt.option_text}</span>
                    {isCorrect && (
                      <span className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        Correct
                      </span>
                    )}
                    {isChosen && !isCorrect && (
                      <span className="text-[11px] font-bold uppercase text-[#9E142C] dark:text-rose-300">
                        Your Answer
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {item.explanation && (
              <div className="mt-4 rounded-md border border-teal-200 bg-teal-50/70 p-3.5 text-sm text-slate-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-slate-200">
                <span className="font-bold text-[#084C5C] dark:text-teal-300">
                  Explanation:{" "}
                </span>
                <span className="whitespace-pre-line">{item.explanation}</span>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
