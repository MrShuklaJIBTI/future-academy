import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { questionSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { questionId } = await context.params;
  if (!uuidSchema.safeParse(questionId).success) {
    return jsonError("Invalid question identifier.", 400);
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
  const { data: updatedQ, error: qError } = await supabase
    .from("questions")
    .update({
      question_text: parsed.data.questionText,
      marks: parsed.data.marks ?? null,
      explanation: parsed.data.explanation,
      display_order: parsed.data.displayOrder,
    })
    .eq("id", questionId)
    .select("*")
    .maybeSingle();

  if (qError) {
    return jsonError("Unable to update question.", 500);
  }
  if (!updatedQ) {
    return jsonError("Question not found.", 404);
  }

  // Update each option row by (question_id, option_label) so existing response FK references stay intact
  const labelOrder = { A: 1, B: 2, C: 3, D: 4 } as const;

  // Clear current correct flag first so unique partial index doesn't conflict during swap
  await supabase
    .from("answer_options")
    .update({ is_correct: false })
    .eq("question_id", questionId);

  for (const opt of parsed.data.options) {
    const { error: optErr } = await supabase
      .from("answer_options")
      .upsert(
        {
          question_id: questionId,
          option_label: opt.optionLabel,
          option_text: opt.optionText,
          is_correct: opt.isCorrect,
          display_order: labelOrder[opt.optionLabel],
        },
        { onConflict: "question_id,option_label" }
      );

    if (optErr) {
      return jsonError("Unable to update answer options.", 500);
    }
  }

  const { data: options } = await supabase
    .from("answer_options")
    .select("*")
    .eq("question_id", questionId)
    .order("display_order", { ascending: true });

  return jsonOk({ question: { ...updatedQ, options: options ?? [] } });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { questionId } = await context.params;
  if (!uuidSchema.safeParse(questionId).success) {
    return jsonError("Invalid question identifier.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("questions")
    .delete()
    .eq("id", questionId)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete question.", 500);
  }
  if (!data) {
    return jsonError("Question not found.", 404);
  }

  return jsonOk({ deletedId: data.id });
}
