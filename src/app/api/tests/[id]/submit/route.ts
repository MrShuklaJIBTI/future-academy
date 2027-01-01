import { z } from "zod";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk, verifySameOrigin } from "@/lib/security/http";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { submitTestAttemptSchema } from "@/lib/validation/schemas";
import {
  gradeTestAttempt,
  hashAttemptToken,
  type GradableOption,
  type GradableQuestion,
} from "@/lib/tests/scoring";
import type { OptionLabel } from "@/types/database";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonError("Cross-origin request rejected.", 403);
  }

  if (!isSupabaseAdminConfigured()) {
    return jsonError("Online examination service is not configured.", 503);
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`test-submit:${ip}`, 30, 15 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many submission requests. Please wait shortly.", 429);
  }

  const { id: testId } = await context.params;
  if (!uuidSchema.safeParse(testId).success) {
    return jsonError("Invalid test identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = submitTestAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid test submission payload.", 400);
  }

  const adminClient = createAdminSupabaseClient();
  const tokenHash = hashAttemptToken(parsed.data.attemptToken);

  const { data: attempt, error: attemptError } = await adminClient
    .from("test_attempts")
    .select("*")
    .eq("id", parsed.data.attemptId)
    .eq("test_id", testId)
    .eq("attempt_token_hash", tokenHash)
    .maybeSingle();

  if (attemptError || !attempt) {
    return jsonError("Test attempt could not be verified.", 403);
  }

  if (attempt.status !== "in_progress") {
    return jsonError("This test attempt has already been submitted.", 409);
  }

  const { data: testRow, error: testError } = await adminClient
    .from("tests")
    .select(
      "id, title, duration_minutes, marks_per_question, negative_marking_enabled, negative_marks_per_question"
    )
    .eq("id", testId)
    .maybeSingle();

  if (testError || !testRow) {
    return jsonError("Test configuration could not be found.", 404);
  }

  const { data: questionRows, error: qError } = await adminClient
    .from("questions")
    .select("id, question_text, marks, explanation, display_order")
    .eq("test_id", testId)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (qError || !questionRows || questionRows.length === 0) {
    return jsonError("Test questions could not be loaded for grading.", 500);
  }

  const questionIds = questionRows.map((q) => q.id);
  const { data: optionRows, error: optError } = await adminClient
    .from("answer_options")
    .select("id, question_id, option_label, option_text, is_correct, display_order")
    .in("question_id", questionIds)
    .order("display_order", { ascending: true });

  if (optError || !optionRows) {
    return jsonError("Answer options could not be loaded for grading.", 500);
  }

  const optionsByQ = new Map<string, GradableOption[]>();
  for (const opt of optionRows) {
    const list = optionsByQ.get(opt.question_id) ?? [];
    list.push({
      id: opt.id,
      option_label: opt.option_label as OptionLabel,
      option_text: opt.option_text,
      is_correct: Boolean(opt.is_correct),
    });
    optionsByQ.set(opt.question_id, list);
  }

  const gradableQuestions: GradableQuestion[] = questionRows.map((q) => ({
    id: q.id,
    question_text: q.question_text,
    marks: q.marks !== null ? Number(q.marks) : null,
    explanation: q.explanation,
    options: optionsByQ.get(q.id) ?? [],
  }));

  const submittedAt = new Date();
  let graded;
  try {
    graded = gradeTestAttempt({
      test: {
        duration_minutes: testRow.duration_minutes,
        marks_per_question: Number(testRow.marks_per_question),
        negative_marking_enabled: testRow.negative_marking_enabled,
        negative_marks_per_question: Number(testRow.negative_marks_per_question),
      },
      questions: gradableQuestions,
      answers: parsed.data.answers,
      startedAt: new Date(attempt.started_at),
      expiresAt: new Date(attempt.expires_at),
      submittedAt,
      autoSubmitted: parsed.data.autoSubmitted,
    });
  } catch {
    return jsonError("Test grading failed due to incomplete question configuration.", 500);
  }

  // Atomic state transition: only update if status is still 'in_progress'
  const { data: updatedAttempt, error: updateError } = await adminClient
    .from("test_attempts")
    .update({
      status: graded.finalStatus,
      submitted_at: submittedAt.toISOString(),
      time_taken_seconds: graded.timeTakenSeconds,
      total_marks: graded.totalMarks,
      marks_obtained: graded.marksObtained,
      correct_count: graded.correctCount,
      incorrect_count: graded.incorrectCount,
      unattempted_count: graded.unattemptedCount,
      accuracy_percent: graded.accuracyPercent,
    })
    .eq("id", attempt.id)
    .eq("status", "in_progress")
    .select(
      "id, test_id, student_name, student_class, student_contact, status, started_at, expires_at, submitted_at, time_taken_seconds, total_marks, marks_obtained, correct_count, incorrect_count, unattempted_count, accuracy_percent, created_at, updated_at"
    )
    .maybeSingle();

  if (updateError) {
    return jsonError("Failed to record test result.", 500);
  }

  if (!updatedAttempt) {
    return jsonError("This test attempt has already been submitted.", 409);
  }

  const responsePayload = graded.responseRows.map((row) => ({
    attempt_id: attempt.id,
    question_id: row.question_id,
    selected_option_id: row.selected_option_id,
    is_correct: row.is_correct,
    marks_awarded: row.marks_awarded,
  }));

  const { error: respError } = await adminClient
    .from("test_responses")
    .insert(responsePayload);

  if (respError) {
    return jsonError("Failed to store detailed question responses.", 500);
  }

  return jsonOk({
    attempt: updatedAttempt,
    test: {
      id: testRow.id,
      title: testRow.title,
      duration_minutes: testRow.duration_minutes,
      marks_per_question: Number(testRow.marks_per_question),
      negative_marking_enabled: testRow.negative_marking_enabled,
      negative_marks_per_question: Number(testRow.negative_marks_per_question),
    },
    review: graded.review,
  });
}
