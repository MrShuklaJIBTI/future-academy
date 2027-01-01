import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { testSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid test identifier.", 400);
  }

  const { supabase } = auth.context;
  const [testRes, questionsRes, attemptsRes] = await Promise.all([
    supabase.from("tests").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("questions")
      .select("*")
      .eq("test_id", id)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("test_attempts")
      .select(
        "id, test_id, student_name, student_class, student_contact, status, started_at, submitted_at, time_taken_seconds, total_marks, marks_obtained, correct_count, incorrect_count, unattempted_count, accuracy_percent"
      )
      .eq("test_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (testRes.error || !testRes.data) {
    return jsonError("Test not found.", 404);
  }

  const questionIds = (questionsRes.data ?? []).map((q) => q.id);
  let options: Array<Record<string, unknown>> = [];
  if (questionIds.length > 0) {
    const { data: optData } = await supabase
      .from("answer_options")
      .select("*")
      .in("question_id", questionIds)
      .order("display_order", { ascending: true });
    options = optData ?? [];
  }

  const optionsByQ = new Map<string, Array<Record<string, unknown>>>();
  for (const opt of options) {
    const qId = String(opt.question_id);
    const arr = optionsByQ.get(qId) ?? [];
    arr.push(opt);
    optionsByQ.set(qId, arr);
  }

  const questions = (questionsRes.data ?? []).map((q) => ({
    ...q,
    options: optionsByQ.get(q.id) ?? [],
  }));

  return jsonOk({
    test: testRes.data,
    questions,
    attempts: attemptsRes.data ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid test identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid test values.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("tests")
    .update({
      chapter_id: parsed.data.chapterId,
      title: parsed.data.title,
      description: parsed.data.description,
      duration_minutes: parsed.data.durationMinutes,
      marks_per_question: parsed.data.marksPerQuestion,
      negative_marking_enabled: parsed.data.negativeMarkingEnabled,
      negative_marks_per_question: parsed.data.negativeMarkingEnabled
        ? parsed.data.negativeMarksPerQuestion
        : 0,
      is_published: parsed.data.isPublished,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to update test.", 500);
  }
  if (!data) {
    return jsonError("Test not found.", 404);
  }

  return jsonOk({ test: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid test identifier.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("tests")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete test.", 500);
  }
  if (!data) {
    return jsonError("Test not found.", 404);
  }

  return jsonOk({ deletedId: data.id });
}
