import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { enquiryUpdateSchema } from "@/lib/validation/schemas";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid enquiry identifier.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = enquiryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid enquiry update values.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("admission_enquiries")
    .update({
      status: parsed.data.status,
      admin_notes: parsed.data.adminNotes,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to update admission enquiry.", 500);
  }
  if (!data) {
    return jsonError("Enquiry not found.", 404);
  }

  return jsonOk({ enquiry: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid enquiry identifier.", 400);
  }

  const { data, error } = await auth.context.supabase
    .from("admission_enquiries")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return jsonError("Unable to delete admission enquiry.", 500);
  }
  if (!data) {
    return jsonError("Enquiry not found.", 404);
  }

  return jsonOk({ deletedId: data.id });
}
