import { z } from "zod";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk, verifySameOrigin } from "@/lib/security/http";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { startTestAttemptSchema } from "@/lib/validation/schemas";
import { generateAttemptToken } from "@/lib/tests/scoring";
import type { OptionLabel, PublicOption, PublicQuestion } from "@/types/database";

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
  const limit = checkRateLimit(`test-start:${ip}`, 20, 15 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many test requests. Please wait before trying again.", 429);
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

  const parsed = startTestAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please enter valid student details to start the test.", 400);
  }

  const adminClient = createAdminSupabaseClient();

  const { data: testRow, error: testError } = await adminClient
    .from("tests")
    .select(
      "id, chapter_id, title, description, duration_minutes, marks_per_question, negative_marking_enabled, negative_marks_per_question, is_published, chapters(is_published, chapter_number, title)"
    )
    .eq("id", testId)
    .eq("is_published", true)
    .maybeSingle();

  if (testError || !testRow) {
    return jsonError("Test not found or not currently published.", 404);
  }

  const chapterData = Array.isArray(testRow.chapters)
    ? testRow.chapters[0]
    : testRow.chapters;
  if (!chapterData?.is_published) {
    return jsonError("Test is not currently available.", 404);
  }

  // Explicitly omit `explanation` and `is_correct` so answer keys never enter memory for this response.
  const { data: questionRows, error: qError } = await adminClient
    .from("questions")
    .select("id, test_id, question_text, marks, display_order")
    .eq("test_id", testId)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (qError || !questionRows || questionRows.length === 0) {
    return jsonError("This test does not have any published questions yet.", 400);
  }

  const questionIds = questionRows.map((q) => q.id);
  const { data: optionRows, error: optError } = await adminClient
    .from("answer_options")
    .select("id, question_id, option_label, option_text, display_order")
    .in("question_id", questionIds)
    .order("display_order", { ascending: true });

  if (optError || !optionRows) {
    return jsonError("Unable to load test options.", 500);
  }

  const optionsByQ = new Map<string, PublicOption[]>();
  for (const opt of optionRows) {
    const list = optionsByQ.get(opt.question_id) ?? [];
    list.push({
      id: opt.id,
      question_id: opt.question_id,
      option_label: opt.option_label as OptionLabel,
      option_text: opt.option_text,
      display_order: opt.display_order,
    });
    optionsByQ.set(opt.question_id, list);
  }

  const publicQuestions: PublicQuestion[] = questionRows.map((q) => ({
    id: q.id,
    test_id: q.test_id,
    question_text: q.question_text,
    marks: q.marks !== null ? Number(q.marks) : null,
    display_order: q.display_order,
    options: optionsByQ.get(q.id) ?? [],
  }));

  if (publicQuestions.some((q) => q.options.length < 2)) {
    return jsonError("One or more test questions are incomplete.", 500);
  }

  const startedAt = new Date();
  const expiresAt = new Date(
    startedAt.getTime() + testRow.duration_minutes * 60 * 1000
  );
  const { rawToken, tokenHash } = generateAttemptToken();

  const { data: attempt, error: attemptError } = await adminClient
    .from("test_attempts")
    .insert({
      test_id: testId,
      student_name: parsed.data.studentName,
      student_class: parsed.data.studentClass ?? null,
      student_contact: parsed.data.studentContact ?? null,
      attempt_token_hash: tokenHash,
      status: "in_progress",
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
    .select("id, started_at, expires_at")
    .single();

  if (attemptError || !attempt) {
    return jsonError("Failed to start test attempt.", 500);
  }

  return jsonOk(
    {
      attemptId: attempt.id,
      attemptToken: rawToken,
      startedAt: attempt.started_at,
      expiresAt: attempt.expires_at,
      test: {
        id: testRow.id,
        title: testRow.title,
        description: testRow.description,
        duration_minutes: testRow.duration_minutes,
        marks_per_question: Number(testRow.marks_per_question),
        negative_marking_enabled: testRow.negative_marking_enabled,
        negative_marks_per_question: Number(testRow.negative_marks_per_question),
      },
      questions: publicQuestions,
    },
    201
  );
}
