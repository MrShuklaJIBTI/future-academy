import { describe, expect, it } from "vitest";
import {
  generateAttemptToken,
  gradeTestAttempt,
  hashAttemptToken,
} from "@/lib/tests/scoring";
import {
  buildAdmissionWhatsAppUrl,
  normalizeWhatsAppDigits,
} from "@/lib/utils/whatsapp";

describe("MCQ grading engine and WhatsApp builder", () => {
  it("grades MCQ attempts server-side with negative marking, accuracy, and expiry enforcement", () => {
    const startedAt = new Date("2027-01-01T10:00:00.000Z");
    const expiresAt = new Date("2027-01-01T10:10:00.000Z"); // 10 minutes
    const submittedAt = new Date("2027-01-01T10:11:00.000Z"); // 1 minute past expiry

    const result = gradeTestAttempt({
      test: {
        duration_minutes: 10,
        marks_per_question: 4,
        negative_marking_enabled: true,
        negative_marks_per_question: 1,
      },
      questions: [
        {
          id: "q1",
          question_text: "Question 1",
          marks: null,
          explanation: "Q1 explanation",
          options: [
            { id: "q1-a", option_label: "A", option_text: "Ans A", is_correct: true },
            { id: "q1-b", option_label: "B", option_text: "Ans B", is_correct: false },
            { id: "q1-c", option_label: "C", option_text: "Ans C", is_correct: false },
            { id: "q1-d", option_label: "D", option_text: "Ans D", is_correct: false },
          ],
        },
        {
          id: "q2",
          question_text: "Question 2",
          marks: null,
          explanation: "Q2 explanation",
          options: [
            { id: "q2-a", option_label: "A", option_text: "Ans A", is_correct: false },
            { id: "q2-b", option_label: "B", option_text: "Ans B", is_correct: true },
            { id: "q2-c", option_label: "C", option_text: "Ans C", is_correct: false },
            { id: "q2-d", option_label: "D", option_text: "Ans D", is_correct: false },
          ],
        },
        {
          id: "q3",
          question_text: "Question 3",
          marks: null,
          explanation: null,
          options: [
            { id: "q3-a", option_label: "A", option_text: "Ans A", is_correct: false },
            { id: "q3-b", option_label: "B", option_text: "Ans B", is_correct: false },
            { id: "q3-c", option_label: "C", option_text: "Ans C", is_correct: true },
            { id: "q3-d", option_label: "D", option_text: "Ans D", is_correct: false },
          ],
        },
      ],
      answers: [
        { questionId: "q1", selectedOptionId: "q1-a" }, // Correct: +4
        { questionId: "q2", selectedOptionId: "q2-a" }, // Incorrect: -1
        { questionId: "q3", selectedOptionId: "q1-a" }, // Foreign option ID -> treated as unattempted!
      ],
      startedAt,
      expiresAt,
      submittedAt,
      autoSubmitted: false,
    });

    expect(result.totalMarks).toBe(12);
    expect(result.marksObtained).toBe(3);
    expect(result.correctCount).toBe(1);
    expect(result.incorrectCount).toBe(1);
    expect(result.unattemptedCount).toBe(1);
    expect(result.accuracyPercent).toBe(50);
    expect(result.timeTakenSeconds).toBe(600); // clamped to 10 minutes
    expect(result.wasExpired).toBe(true);
    expect(result.finalStatus).toBe("auto_submitted");
  });

  it("generates unique attempt tokens and deterministic SHA-256 hashes", () => {
    const { rawToken, tokenHash } = generateAttemptToken();
    expect(rawToken.length).toBe(64);
    expect(hashAttemptToken(rawToken)).toBe(tokenHash);
  });

  it("builds official wa.me click-to-chat URLs and returns null when unconfigured", () => {
    expect(normalizeWhatsAppDigits("")).toBeNull();
    expect(
      buildAdmissionWhatsAppUrl("", {
        studentName: "Rohan",
        parentName: "Meena",
        contactNumber: "9876543210",
        currentClass: "Class 10",
        interestedSubject: "Mathematics",
      })
    ).toBeNull();

    const url = buildAdmissionWhatsAppUrl("9876543210", {
      academyName: "FUTURE ACADEMY",
      studentName: "Rohan",
      parentName: "Meena",
      contactNumber: "9876543210",
      currentClass: "Class 10",
      interestedSubject: "Mathematics",
      schoolName: "Kendriya Vidyalaya",
    });

    expect(url).toContain("https://wa.me/919876543210?text=");
    expect(decodeURIComponent(url!)).toContain("Student Name: Rohan");
    expect(decodeURIComponent(url!)).toContain("Class: Class 10");
  });
});
