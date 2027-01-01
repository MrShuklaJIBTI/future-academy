import { describe, expect, it } from "vitest";
import {
  announcementSchema,
  createAdminAccountSchema,
  enquirySchema,
  indianMobileSchema,
  questionSchema,
  websiteSettingsSchema,
} from "@/lib/validation/schemas";

describe("Validation schemas", () => {
  it("normalizes and validates Indian mobile numbers", () => {
    expect(indianMobileSchema.parse("+91 98765-43210")).toBe("9876543210");
    expect(indianMobileSchema.parse("09123456789")).toBe("9123456789");
    expect(indianMobileSchema.safeParse("5876543210").success).toBe(false);
    expect(indianMobileSchema.safeParse("98765").success).toBe(false);
  });

  it("enforces Class 9-12 subject rules on admission enquiries", () => {
    const validClass10 = enquirySchema.safeParse({
      studentName: "Aarav Sharma",
      parentName: "Rajesh Sharma",
      contactNumber: "9876543210",
      currentClass: "Class 10",
      interestedSubject: "Mathematics & Science",
    });
    expect(validClass10.success).toBe(true);

    const invalidClass12Science = enquirySchema.safeParse({
      studentName: "Diya Verma",
      parentName: "Sunil Verma",
      contactNumber: "9876543210",
      currentClass: "Class 12",
      interestedSubject: "Science",
    });
    expect(invalidClass12Science.success).toBe(false);

    const validClass12Math = enquirySchema.safeParse({
      studentName: "Diya Verma",
      parentName: "Sunil Verma",
      contactNumber: "9876543210",
      currentClass: "Class 12",
      interestedSubject: "Mathematics",
    });
    expect(validClass12Math.success).toBe(true);
  });

  it("rejects announcements where expiry is not after publish time", () => {
    const bad = announcementSchema.safeParse({
      title: "Holiday Notice",
      content: "Closed tomorrow.",
      category: "holiday",
      isActive: true,
      publishedAt: "2027-02-01T10:00:00.000Z",
      expiresAt: "2027-02-01T09:00:00.000Z",
    });
    expect(bad.success).toBe(false);
  });

  it("requires 4 options A-D with exactly 1 correct answer", () => {
    const twoCorrect = questionSchema.safeParse({
      questionText: "What is 2 + 2?",
      options: [
        { optionLabel: "A", optionText: "3", isCorrect: false },
        { optionLabel: "B", optionText: "4", isCorrect: true },
        { optionLabel: "C", optionText: "5", isCorrect: true },
        { optionLabel: "D", optionText: "6", isCorrect: false },
      ],
    });
    expect(twoCorrect.success).toBe(false);

    const valid = questionSchema.safeParse({
      questionText: "What is 2 + 2?",
      options: [
        { optionLabel: "A", optionText: "3", isCorrect: false },
        { optionLabel: "B", optionText: "4", isCorrect: true },
        { optionLabel: "C", optionText: "5", isCorrect: false },
        { optionLabel: "D", optionText: "6", isCorrect: false },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("blocks unsafe embed URLs in website settings", () => {
    const unsafeEmbed = websiteSettingsSchema.safeParse({
      academyName: "FUTURE ACADEMY",
      aboutTitle: "About FUTURE ACADEMY",
      googleMapsEmbedUrl: "https://evil.example.com/maps/embed",
    });
    expect(unsafeEmbed.success).toBe(false);

    const validEmbed = websiteSettingsSchema.safeParse({
      academyName: "FUTURE ACADEMY",
      aboutTitle: "About FUTURE ACADEMY",
      googleMapsEmbedUrl: "https://www.google.com/maps/embed?pb=!1m18",
    });
    expect(validEmbed.success).toBe(true);
  });

  it("enforces strong password policy for admin account creation", () => {
    expect(
      createAdminAccountSchema.safeParse({
        fullName: "Co-Admin",
        email: "papa@example.com",
        password: "admin123",
        role: "admin",
      }).success
    ).toBe(false);

    expect(
      createAdminAccountSchema.safeParse({
        fullName: "Co-Admin",
        email: "papa@example.com",
        password: "lowercaseonly",
        role: "admin",
      }).success
    ).toBe(false);

    expect(
      createAdminAccountSchema.safeParse({
        fullName: "Co-Admin",
        email: "papa@example.com",
        password: "StrongPass99",
        role: "admin",
      }).success
    ).toBe(true);
  });
});
