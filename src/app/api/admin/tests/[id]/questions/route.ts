import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { questionSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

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

  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid question fields.", 400);
  }

  const { supabase } = auth.context;
  const { data: question, error: qError } = await supabase
    .from("questions")
    .insert({
      test_id: testId,
      question_text: parsed.data.questionText,
      marks: parsed.data.marks ?? null,
      explanation: parsed.data.explanation,
      display_order: parsed.data.displayOrder,
    })
    .select("*")
    .single();

  if (qError || !question) {
    return jsonError("Unable to create question.", 500);
  }

  const labelOrder = { A: 1, B: 2, C: 3, D: 4 } as const;
  const optionRows = parsed.data.options.map((opt) => ({
    question_id: question.id,
    option_label: opt.optionLabel,
    option_text: opt.optionText,
    is_correct: opt.isCorrect,
    display_order: labelOrder[opt.optionLabel],
  }));

  const { data: insertedOptions, error: optError } = await supabase
    .from("answer_options")
    .insert(optionRows)
    .select("*")
    .order("display_order", { ascending: true });

  if (optError || !insertedOptions) {
    await supabase.from("questions").delete().eq("id", question.id);
    return jsonError("Unable to save answer options.", 500);
  }

  return jsonOk({ question: { ...question, options: insertedOptions } }, 201);
}
