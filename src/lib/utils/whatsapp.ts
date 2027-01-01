export interface WhatsAppEnquiryPayload {
  academyName?: string;
  studentName: string;
  parentName: string;
  contactNumber: string;
  currentClass: string;
  interestedSubject: string;
  schoolName?: string | null;
  message?: string | null;
}

/**
 * Normalizes an Indian phone/WhatsApp number to digits with 91 country code for wa.me.
 * Returns null if the number is empty or invalid.
 */
export function normalizeWhatsAppDigits(rawNumber: string | null | undefined): string | null {
  if (!rawNumber) return null;
  const digits = rawNumber.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (/^0[6-9]\d{9}$/.test(digits)) {
    return `91${digits.slice(1)}`;
  }
  return null;
}

/**
 * Generates an official WhatsApp Click-to-Chat URL (https://wa.me/<number>?text=...)
 * with pre-filled enquiry details so the parent or student can manually send it.
 */
export function buildAdmissionWhatsAppUrl(
  rawWhatsAppNumber: string | null | undefined,
  enquiry: WhatsAppEnquiryPayload
): string | null {
  const normalized = normalizeWhatsAppDigits(rawWhatsAppNumber);
  if (!normalized) return null;

  const academy = enquiry.academyName?.trim() || "FUTURE ACADEMY";
  const lines = [
    `Hello ${academy},`,
    `I would like to submit an admission enquiry:`,
    `Student Name: ${enquiry.studentName}`,
    `Parent/Guardian Name: ${enquiry.parentName}`,
    `Contact Number: ${enquiry.contactNumber}`,
    `Class: ${enquiry.currentClass}`,
    `Interested Subject(s): ${enquiry.interestedSubject}`,
  ];

  if (enquiry.schoolName && enquiry.schoolName.trim()) {
    lines.push(`School: ${enquiry.schoolName.trim()}`);
  }
  if (enquiry.message && enquiry.message.trim()) {
    lines.push(`Message: ${enquiry.message.trim()}`);
  }

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${normalized}?text=${text}`;
}
