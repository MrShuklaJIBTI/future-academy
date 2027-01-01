import { z } from "zod";
import { sanitizeExternalUrl, sanitizeMapsEmbedUrl } from "@/lib/security/http";

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export const indianMobileSchema = z
  .string()
  .trim()
  .transform(normalizeIndianMobile)
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
  });

export const optionalIndianMobileSchema = z
  .string()
  .trim()
  .optional()
  .default("")
  .transform((val) => (val ? normalizeIndianMobile(val) : ""))
  .refine((val) => val === "" || /^[6-9]\d{9}$/.test(val), {
    message: "Enter a valid 10-digit Indian mobile number or leave blank.",
  });

export const classOptions = ["Class 9", "Class 10", "Class 11", "Class 12"] as const;
export const subjectInterestOptions = [
  "Mathematics",
  "Science",
  "Mathematics & Science",
] as const;

export const enquirySchema = z
  .object({
    studentName: z
      .string()
      .trim()
      .min(2, "Student name must be at least 2 characters.")
      .max(100, "Student name cannot exceed 100 characters."),
    parentName: z
      .string()
      .trim()
      .min(2, "Parent/Guardian name must be at least 2 characters.")
      .max(100, "Parent/Guardian name cannot exceed 100 characters."),
    contactNumber: indianMobileSchema,
    currentClass: z.enum(classOptions, {
      message: "Please select Class 9, Class 10, Class 11, or Class 12.",
    }),
    interestedSubject: z.enum(subjectInterestOptions, {
      message: "Please select an interested subject.",
    }),
    schoolName: z
      .string()
      .trim()
      .max(150, "School name cannot exceed 150 characters.")
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null)),
    message: z
      .string()
      .trim()
      .max(1000, "Additional message cannot exceed 1000 characters.")
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null)),
  })
  .superRefine((data, ctx) => {
    if (
      (data.currentClass === "Class 11" || data.currentClass === "Class 12") &&
      data.interestedSubject !== "Mathematics"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["interestedSubject"],
        message: `${data.currentClass} currently offers Mathematics only.`,
      });
    }
  });

export const enquiryUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "enrolled", "closed"]),
  adminNotes: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const chapterSchema = z.object({
  subjectId: z.string().uuid("Invalid subject identifier."),
  chapterNumber: z.coerce.number().int().min(1).max(100),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional().default(""),
  ncertReferenceNote: z.string().trim().max(500).optional().default(""),
  ncertOfficialUrl: z
    .string()
    .trim()
    .optional()
    .default("https://ncert.nic.in/textbook.php")
    .transform((v) => sanitizeExternalUrl(v) || "https://ncert.nic.in/textbook.php"),
  isPublished: z.boolean().default(false),
});

export const resourceTypeValues = [
  "chapter_notes",
  "important_formulas",
  "solved_examples",
  "practice_questions",
  "additional_resources",
] as const;

export const studyResourceMetaSchema = z.object({
  chapterId: z.string().uuid("Invalid chapter identifier."),
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1000).optional().default(""),
  resourceType: z.enum(resourceTypeValues),
  externalUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? sanitizeExternalUrl(v) : null)),
  isPublished: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(500).default(0),
});

export const announcementSchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    content: z.string().trim().min(2).max(3000),
    category: z.enum(["holiday", "general", "exam", "admission"]).default("general"),
    isActive: z.boolean().default(true),
    publishedAt: z.string().datetime({ offset: true }).optional(),
    expiresAt: z.string().datetime({ offset: true }).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.publishedAt && data.expiresAt) {
      if (new Date(data.expiresAt) <= new Date(data.publishedAt)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["expiresAt"],
          message: "Expiry date must be later than the publish date.",
        });
      }
    }
  });

export const testSchema = z.object({
  chapterId: z.string().uuid("Invalid chapter identifier."),
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1000).optional().default(""),
  durationMinutes: z.coerce.number().int().min(1).max(300),
  marksPerQuestion: z.coerce.number().positive().max(100),
  negativeMarkingEnabled: z.boolean().default(false),
  negativeMarksPerQuestion: z.coerce.number().min(0).max(100).default(0),
  isPublished: z.boolean().default(false),
});

export const optionInputSchema = z.object({
  optionLabel: z.enum(["A", "B", "C", "D"]),
  optionText: z.string().trim().min(1, "Option text is required.").max(500),
  isCorrect: z.boolean(),
});

export const questionSchema = z
  .object({
    questionText: z.string().trim().min(2).max(2000),
    marks: z.coerce.number().positive().max(100).optional().nullable(),
    explanation: z
      .string()
      .trim()
      .max(2000)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
    options: z.array(optionInputSchema).length(4, "Exactly 4 answer options (A-D) are required."),
  })
  .superRefine((data, ctx) => {
    const labels = new Set(data.options.map((o) => o.optionLabel));
    if (labels.size !== 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Options must have unique labels A, B, C, and D.",
      });
    }
    const correctCount = data.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Exactly one answer option must be marked as correct.",
      });
    }
  });

export const startTestAttemptSchema = z.object({
  studentName: z.string().trim().min(2, "Please enter your name.").max(100),
  studentClass: z.enum(classOptions).optional().nullable(),
  studentContact: optionalIndianMobileSchema.transform((v) => (v ? v : null)),
});

export const submitTestAttemptSchema = z.object({
  attemptId: z.string().uuid(),
  attemptToken: z.string().min(20).max(256),
  autoSubmitted: z.boolean().optional().default(false),
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      selectedOptionId: z.string().uuid().nullable(),
    })
  ),
});

const optionalHttpsUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((v) => v === "" || sanitizeExternalUrl(v) !== null, {
    message: "Please enter a valid http(s) URL or leave blank.",
  });

export const websiteSettingsSchema = z.object({
  academyName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(240).optional().default(""),
  aboutTitle: z.string().trim().min(2).max(160),
  aboutContent: z.string().trim().max(6000).optional().default(""),
  contactPhone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default("")
    .refine((v) => v === "" || /^[+\d\s()-]{7,20}$/.test(v), {
      message: "Enter a valid phone number or leave blank.",
    }),
  whatsappNumber: optionalIndianMobileSchema,
  contactEmail: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || z.string().email().safeParse(v).success, {
      message: "Enter a valid email address or leave blank.",
    }),
  address: z.string().trim().max(500).optional().default(""),
  googleMapsUrl: optionalHttpsUrl,
  googleMapsEmbedUrl: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || sanitizeMapsEmbedUrl(v) !== null, {
      message:
        "Google Maps Embed URL must be an https://www.google.com/maps... or https://maps.google.com/maps... URL.",
    }),
  operatingHours: z.string().trim().max(300).optional().default(""),
  socialLinks: z
    .object({
      youtube: optionalHttpsUrl,
      instagram: optionalHttpsUrl,
      facebook: optionalHttpsUrl,
      telegram: optionalHttpsUrl,
    })
    .optional()
    .default({ youtube: "", instagram: "", facebook: "", telegram: "" }),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid administrator email."),
  password: z.string().min(1, "Password is required.").max(200),
});

const WEAK_ADMIN_PASSWORDS = new Set([
  "admin123",
  "password",
  "password123",
  "12345678",
  "futureacademy",
  "admin@123",
]);

export const adminStrongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .refine((p) => !WEAK_ADMIN_PASSWORDS.has(p.toLowerCase()), {
    message: "Please choose a stronger password (common default passwords are not allowed).",
  })
  .refine((p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p), {
    message: "Password must include uppercase, lowercase, and numeric characters.",
  });

export const createAdminAccountSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email address.").transform((e) => e.toLowerCase()),
  password: adminStrongPasswordSchema,
  role: z.enum(["admin", "super_admin"]).default("admin"),
});

export const updateAdminAccountSchema = z.object({
  role: z.enum(["admin", "super_admin"]).optional(),
  isActive: z.boolean().optional(),
});
