import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError, jsonOk, verifySameOrigin } from "@/lib/security/http";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { enquirySchema } from "@/lib/validation/schemas";
import { buildAdmissionWhatsAppUrl } from "@/lib/utils/whatsapp";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonError("Cross-origin request rejected.", 403);
  }

  if (!isSupabaseAdminConfigured()) {
    return jsonError(
      "Admission enquiry service is not configured yet. Please contact the administrator.",
      503
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`enquiry-submit:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError(
      "Too many enquiries submitted recently. Please wait a few minutes before trying again.",
      429,
      undefined,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      fieldErrors[key] = fieldErrors[key] || [];
      fieldErrors[key].push(issue.message);
    }
    return jsonError("Please correct the highlighted fields.", 400, fieldErrors);
  }

  const adminClient = createAdminSupabaseClient();
  const { data: inserted, error: insertError } = await adminClient
    .from("admission_enquiries")
    .insert({
      student_name: parsed.data.studentName,
      parent_name: parsed.data.parentName,
      contact_number: parsed.data.contactNumber,
      current_class: parsed.data.currentClass,
      interested_subject: parsed.data.interestedSubject,
      school_name: parsed.data.schoolName,
      message: parsed.data.message,
      status: "new",
    })
    .select("id, created_at")
    .single();

  if (insertError || !inserted) {
    return jsonError("Unable to save admission enquiry at this time.", 500);
  }

  const { data: settings } = await adminClient
    .from("website_settings")
    .select("academy_name, whatsapp_number")
    .eq("id", 1)
    .maybeSingle<{ academy_name: string; whatsapp_number: string }>();

  const whatsappUrl = buildAdmissionWhatsAppUrl(settings?.whatsapp_number, {
    academyName: settings?.academy_name,
    studentName: parsed.data.studentName,
    parentName: parsed.data.parentName,
    contactNumber: parsed.data.contactNumber,
    currentClass: parsed.data.currentClass,
    interestedSubject: parsed.data.interestedSubject,
    schoolName: parsed.data.schoolName,
    message: parsed.data.message,
  });

  return jsonOk(
    {
      enquiryId: inserted.id,
      createdAt: inserted.created_at,
      whatsappUrl,
      whatsappConfigured: Boolean(whatsappUrl),
      note: whatsappUrl
        ? "Your enquiry has been saved. Use the WhatsApp button below to open WhatsApp with your pre-filled message and send it manually."
        : "Your enquiry has been saved. WhatsApp integration will be available once the academy WhatsApp number is configured in Website Settings.",
    },
    201
  );
}
