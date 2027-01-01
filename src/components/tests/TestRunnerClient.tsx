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

  // Intro student form state
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState(testInfo.class_name || "Class 9");
  const [studentContact, setStudentContact] = useState("");
  const [starting, setStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active exam state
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

  // Result state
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

  // Countdown timer synced to server expiresAt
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
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-[#0B1F44] px-2.5 py-0.5 text-white">
            {testInfo.class_name}
          </span>
          <span className="rounded bg-blue-50 px-2.5 py-0.5 text-[#1E40AF]">
            {testInfo.subject_name}
          </span>
          <span className="text-slate-500">
            Chapter {testInfo.chapter_number}: {testInfo.chapter_title}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-[#0B1F44]">{testInfo.title}</h1>
        {testInfo.description && (
          <p className="mt-2 text-sm text-slate-600">{testInfo.description}</p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Questions</p>
            <p className="font-bold text-[#0B1F44]">{testInfo.question_count}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Duration</p>
            <p className="font-bold text-[#0B1F44]">{testInfo.duration_minutes} mins</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Marks / Q</p>
            <p className="font-bold text-[#0B1F44]">+{testInfo.marks_per_question}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Negative</p>
            <p className="font-bold text-[#0B1F44]">
              {testInfo.negative_marking_enabled
                ? `-${testInfo.negative_marks_per_question}`
                : "None"}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleStartTest} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="test-student-name"
              className="block text-sm font-semibold text-slate-800"
            >
              Student Name <span className="text-[#C81E2B]">*</span>
            </label>
            <input
              id="test-student-name"
              type="text"
              required
              minLength={2}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter your full name"
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="test-student-class"
                className="block text-sm font-semibold text-slate-800"
              >
                Class
              </label>
              <select
                id="test-student-class"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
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
                className="block text-sm font-semibold text-slate-800"
              >
                Mobile Number <span className="text-slate-500 font-normal">(Optional)</span>
              </label>
              <input
                id="test-student-contact"
                type="tel"
                inputMode="numeric"
                value={studentContact}
                onChange={(e) => setStudentContact(e.target.value)}
                placeholder="10-digit Indian mobile"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-slate-700">
            The countdown timer begins immediately when you click Begin Test and
            automatically submits your answers when time expires.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/tests"
              className="text-sm font-semibold text-slate-600 hover:text-[#0B1F44]"
            >
              ← Back to All Tests
            </Link>
            <button
              type="submit"
              disabled={starting}
              className="inline-flex items-center gap-2 rounded-md bg-[#C81E2B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#A61722] disabled:opacity-60 cursor-pointer"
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
        {/* Top Exam Status Bar */}
        <div className="sticky top-16 z-30 rounded-lg border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {testInfo.class_name} · {testInfo.subject_name}
            </p>
            <h1 className="text-base font-bold text-[#0B1F44] sm:text-lg">
              {testInfo.title}
            </h1>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-sm font-bold ${
                isLowTime
                  ? "border-red-300 bg-red-50 text-[#C81E2B]"
                  : "border-blue-200 bg-blue-50 text-[#0B1F44]"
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
              className="rounded-md bg-[#C81E2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A61722] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Question Card */}
          <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-5 sm:p-7 flex flex-col justify-between">
            {currentQuestion && (
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="text-sm font-bold text-[#1E40AF]">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Marks: {currentQuestion.marks ?? testInfo.marks_per_question}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-line text-base font-medium leading-relaxed text-slate-900">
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
                            ? "border-[#1E40AF] bg-blue-50 text-[#0B1F44]"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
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
                          className="mt-0.5 h-4 w-4 accent-[#1E40AF]"
                        />
                        <span className="font-bold text-[#0B1F44]">
                          {opt.option_label}.
                        </span>
                        <span className="flex-1">{opt.option_text}</span>
                      </label>
                    );
                  })}
                </fieldset>
              </div>
            )}

            <div className="mt-8 border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
                    className="rounded-md px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1F44] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#C81E2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A61722] cursor-pointer"
                >
                  Review &amp; Submit
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator */}
          <aside className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 self-start">
            <h2 className="text-sm font-bold text-[#0B1F44]">Question Navigator</h2>
            <div className="mt-2 flex gap-4 text-xs text-slate-600">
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
                        ? "border-2 border-[#0B1F44] bg-blue-50 text-[#0B1F44]"
                        : isAnswered
                          ? "bg-[#1E40AF] text-white"
                          : "border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Submit Confirmation Dialog */}
        {showConfirmModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          >
            <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#C81E2B]" />
                <div>
                  <h3 id="submit-confirm-title" className="text-lg font-bold text-[#0B1F44]">
                    Confirm Test Submission
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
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
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitExam(false)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#C81E2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A61722] disabled:opacity-60 cursor-pointer"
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

  // Result & Answer Review Screen
  if (!result) return null;
  const { attempt, review } = result;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
              Examination Result ·{" "}
              {attempt.status === "auto_submitted"
                ? "Auto-submitted on Time Expiry"
                : "Submitted"}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#0B1F44]">
              {result.test.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Student: <strong className="text-slate-900">{attempt.student_name}</strong>
              {attempt.student_class ? ` (${attempt.student_class})` : ""}
            </p>
          </div>
          <Link
            href="/tests"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0B1F44] hover:bg-slate-50"
          >
            Back to All Tests
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Total Marks</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F44]">{attempt.total_marks}</p>
          </div>
          <div className="rounded-md border border-blue-200 bg-blue-50 p-3.5">
            <p className="text-xs text-[#1E40AF]">Marks Obtained</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F44]">
              {attempt.marks_obtained}
            </p>
          </div>
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3.5">
            <p className="text-xs text-emerald-700">Correct</p>
            <p className="mt-1 text-lg font-bold text-emerald-900">
              {attempt.correct_count}
            </p>
          </div>
          <div className="rounded-md border border-red-200 bg-red-50 p-3.5">
            <p className="text-xs text-[#C81E2B]">Incorrect</p>
            <p className="mt-1 text-lg font-bold text-[#C81E2B]">
              {attempt.incorrect_count}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Unattempted</p>
            <p className="mt-1 text-lg font-bold text-slate-800">
              {attempt.unattempted_count}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Accuracy</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F44]">
              {attempt.accuracy_percent}%
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Time Taken</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#0B1F44]">
              {formatClock(attempt.time_taken_seconds ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Answer Review */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#0B1F44]">
          Answer Review &amp; Explanations
        </h2>

        {review.map((item, idx) => (
          <article
            key={item.question_id}
            className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#1E40AF]">
                Question {idx + 1}
              </span>
              <div className="flex items-center gap-2 text-xs font-semibold">
                {item.selected_option_id === null ? (
                  <span className="rounded bg-slate-100 px-2.5 py-0.5 text-slate-700">
                    Unattempted (0 marks)
                  </span>
                ) : item.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Correct (+{item.marks_awarded})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2.5 py-0.5 text-[#C81E2B]">
                    <XCircle className="h-3.5 w-3.5" />
                    Incorrect ({item.marks_awarded})
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2 whitespace-pre-line text-base font-medium text-slate-900">
              {item.question_text}
            </p>

            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {item.options.map((opt) => {
                const isCorrect = opt.id === item.correct_option_id;
                const isChosen = opt.id === item.selected_option_id;

                let style = "border-slate-200 bg-white text-slate-700";
                if (isCorrect) {
                  style = "border-emerald-300 bg-emerald-50 text-emerald-950 font-medium";
                } else if (isChosen && !isCorrect) {
                  style = "border-red-300 bg-red-50 text-red-950";
                }

                return (
                  <li
                    key={opt.id}
                    className={`rounded-md border px-3.5 py-2.5 text-sm flex items-start gap-2 ${style}`}
                  >
                    <span className="font-bold">{opt.option_label}.</span>
                    <span className="flex-1">{opt.option_text}</span>
                    {isCorrect && (
                      <span className="text-[11px] font-bold uppercase text-emerald-700">
                        Correct
                      </span>
                    )}
                    {isChosen && !isCorrect && (
                      <span className="text-[11px] font-bold uppercase text-[#C81E2B]">
                        Your Answer
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {item.explanation && (
              <div className="mt-4 rounded-md border border-blue-200 bg-blue-50/70 p-3.5 text-sm text-slate-800">
                <span className="font-bold text-[#0B1F44]">Explanation: </span>
                <span className="whitespace-pre-line">{item.explanation}</span>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
