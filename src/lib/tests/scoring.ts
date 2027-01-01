import crypto from "crypto";
import type { OptionLabel, ReviewQuestionItem } from "@/types/database";

export interface GradableOption {
  id: string;
  option_label: OptionLabel;
  option_text: string;
  is_correct: boolean;
}

export interface GradableQuestion {
  id: string;
  question_text: string;
  marks: number | null;
  explanation: string | null;
  options: GradableOption[];
}

export interface GradableTestConfig {
  duration_minutes: number;
  marks_per_question: number;
  negative_marking_enabled: boolean;
  negative_marks_per_question: number;
}

export interface SubmittedAnswerInput {
  questionId: string;
  selectedOptionId: string | null;
}

export interface GradedTestResult {
  totalMarks: number;
  marksObtained: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  wasExpired: boolean;
  finalStatus: "submitted" | "auto_submitted";
  responseRows: Array<{
    question_id: string;
    selected_option_id: string | null;
    is_correct: boolean;
    marks_awarded: number;
  }>;
  review: ReviewQuestionItem[];
}

const EXPIRY_GRACE_MS = 15_000;

export function generateAttemptToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return { rawToken, tokenHash: hashAttemptToken(rawToken) };
}

export function hashAttemptToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function gradeTestAttempt(params: {
  test: GradableTestConfig;
  questions: GradableQuestion[];
  answers: SubmittedAnswerInput[];
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date;
  autoSubmitted: boolean;
}): GradedTestResult {
  const { test, questions, answers, startedAt, expiresAt, submittedAt, autoSubmitted } = params;

  const answerMap = new Map<string, string | null>();
  for (const ans of answers) {
    answerMap.set(ans.questionId, ans.selectedOptionId);
  }

  let totalMarks = 0;
  let marksObtained = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const responseRows: GradedTestResult["responseRows"] = [];
  const review: ReviewQuestionItem[] = [];

  for (const q of questions) {
    const qMarks = Number(q.marks ?? test.marks_per_question);
    totalMarks += qMarks;

    const correctOption = q.options.find((opt) => opt.is_correct);
    if (!correctOption) {
      throw new Error(`Question ${q.id} is missing a configured correct answer option.`);
    }

    const rawSelectedId = answerMap.get(q.id) ?? null;
    // Validate that selectedOptionId belongs to THIS question (never trust foreign option IDs)
    const validSelectedOption = rawSelectedId
      ? q.options.find((opt) => opt.id === rawSelectedId) ?? null
      : null;

    let isCorrect = false;
    let marksAwarded = 0;

    if (!validSelectedOption) {
      unattemptedCount += 1;
    } else if (validSelectedOption.id === correctOption.id) {
      isCorrect = true;
      marksAwarded = qMarks;
      correctCount += 1;
    } else {
      isCorrect = false;
      incorrectCount += 1;
      marksAwarded = test.negative_marking_enabled
        ? -Math.abs(Number(test.negative_marks_per_question))
        : 0;
    }

    marksObtained += marksAwarded;

    responseRows.push({
      question_id: q.id,
      selected_option_id: validSelectedOption ? validSelectedOption.id : null,
      is_correct: isCorrect,
      marks_awarded: roundTwo(marksAwarded),
    });

    review.push({
      question_id: q.id,
      question_text: q.question_text,
      marks: roundTwo(qMarks),
      marks_awarded: roundTwo(marksAwarded),
      selected_option_id: validSelectedOption ? validSelectedOption.id : null,
      correct_option_id: correctOption.id,
      is_correct: isCorrect,
      explanation: q.explanation,
      options: q.options.map((opt) => ({
        id: opt.id,
        option_label: opt.option_label,
        option_text: opt.option_text,
        is_correct: opt.is_correct,
      })),
    });
  }

  const attemptedCount = correctCount + incorrectCount;
  const accuracyPercent =
    attemptedCount > 0 ? roundTwo((correctCount / attemptedCount) * 100) : 0;

  const maxDurationSeconds = test.duration_minutes * 60;
  const elapsedSeconds = Math.max(
    0,
    Math.floor((submittedAt.getTime() - startedAt.getTime()) / 1000)
  );
  const wasExpired = submittedAt.getTime() > expiresAt.getTime() + EXPIRY_GRACE_MS;
  const timeTakenSeconds = Math.min(elapsedSeconds, maxDurationSeconds);
  const finalStatus = autoSubmitted || wasExpired ? "auto_submitted" : "submitted";

  return {
    totalMarks: roundTwo(totalMarks),
    marksObtained: roundTwo(marksObtained),
    correctCount,
    incorrectCount,
    unattemptedCount,
    accuracyPercent,
    timeTakenSeconds,
    wasExpired,
    finalStatus,
    responseRows,
    review,
  };
}
