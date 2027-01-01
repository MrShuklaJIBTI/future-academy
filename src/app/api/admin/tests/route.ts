import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { testSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { supabase } = auth.context;
  const [testsRes, questionsRes, attemptsRes] = await Promise.all([
    supabase.from("tests").select("*").order("created_at", { ascending: false }),
    supabase.from("questions").select("id, test_id"),
    supabase.from("test_attempts").select("id, test_id, status"),
  ]);

  if (testsRes.error) {
    return jsonError("Unable to load tests.", 500);
  }

  const questionCounts = new Map<string, number>();
  for (const q of questionsRes.data ?? []) {
    questionCounts.set(q.test_id, (questionCounts.get(q.test_id) ?? 0) + 1);
  }

  const attemptCounts = new Map<string, number>();
  for (const a of attemptsRes.data ?? []) {
    if (a.status !== "in_progress") {
      attemptCounts.set(a.test_id, (attemptCounts.get(a.test_id) ?? 0) + 1);
    }
  }

  const tests = (testsRes.data ?? []).map((t) => ({
    ...t,
    questionCount: questionCounts.get(t.id) ?? 0,
    submittedAttemptCount: attemptCounts.get(t.id) ?? 0,
  }));

  return jsonOk({ tests });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid test settings.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("tests")
    .insert({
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
      created_by: auth.context.admin.id,
    })
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("Unable to create test.", 500);
  }

  return jsonOk({ test: data }, 201);
}
