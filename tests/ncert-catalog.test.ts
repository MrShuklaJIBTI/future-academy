import { describe, expect, it } from "vitest";
import {
  NCERT_TEXTBOOK_CATALOG,
  getNcertChapters,
  getNcertSubjects,
} from "@/lib/ncert/catalog";

describe("Official NCERT & CBSE Textbook Catalog", () => {
  it("covers Classes 9 to 12 with exact subjects matching academy scope", () => {
    expect(NCERT_TEXTBOOK_CATALOG.map((c) => c.grade)).toEqual([9, 10, 11, 12]);
    expect(getNcertSubjects(9).map((s) => s.name)).toEqual(["Mathematics", "Science"]);
    expect(getNcertSubjects(10).map((s) => s.name)).toEqual(["Mathematics", "Science"]);
    expect(getNcertSubjects(11).map((s) => s.name)).toEqual(["Mathematics"]);
    expect(getNcertSubjects(12).map((s) => s.name)).toEqual(["Mathematics"]);
  });

  it("uses CBSE syllabus chapters for Class 9 without linking mismatched legacy PDFs", () => {
    const class9Math = getNcertChapters(9, "Mathematics");
    const class9Sci = getNcertChapters(9, "Science");

    expect(class9Math[0]?.title).toBe("Number Systems");
    expect(class9Math.length).toBe(12);
    expect(class9Sci[0]?.title).toBe("Matter in Our Surroundings");
    expect(class9Sci.length).toBe(12);
    for (const ch of [...class9Math, ...class9Sci]) {
      expect(ch.pdfUrl).toBeNull();
    }
  });

  it("maps every Class 10-12 chapter to a unique official ncert.nic.in chapter PDF URL", () => {
    const directChapters = [
      ...getNcertChapters(10, "Mathematics"),
      ...getNcertChapters(10, "Science"),
      ...getNcertChapters(11, "Mathematics"),
      ...getNcertChapters(12, "Mathematics"),
    ];

    expect(directChapters.length).toBe(54);

    const seenCodes = new Set<string>();
    for (const ch of directChapters) {
      expect(ch.pdfCode).toBeTruthy();
      expect(seenCodes.has(ch.pdfCode!)).toBe(false);
      seenCodes.add(ch.pdfCode!);
      expect(ch.pdfUrl).toBe(`https://ncert.nic.in/textbook/pdf/${ch.pdfCode}.pdf`);
    }
  });
});
