import { describe, expect, it } from "vitest";
import {
  NCERT_TEXTBOOK_CATALOG,
  getNcertChapters,
  getNcertSubjects,
} from "@/lib/ncert/catalog";

describe("Official NCERT Textbook Catalog", () => {
  it("covers Classes 9 to 12 with exact subjects matching academy scope", () => {
    expect(NCERT_TEXTBOOK_CATALOG.map((c) => c.grade)).toEqual([9, 10, 11, 12]);
    expect(getNcertSubjects(9).map((s) => s.name)).toEqual(["Mathematics", "Science"]);
    expect(getNcertSubjects(10).map((s) => s.name)).toEqual(["Mathematics", "Science"]);
    expect(getNcertSubjects(11).map((s) => s.name)).toEqual(["Mathematics"]);
    expect(getNcertSubjects(12).map((s) => s.name)).toEqual(["Mathematics"]);
  });

  it("maps every Class 9-12 chapter to a unique official ncert.nic.in chapter PDF URL", () => {
    const allChapters = [
      ...getNcertChapters(9, "Mathematics"),
      ...getNcertChapters(9, "Science"),
      ...getNcertChapters(10, "Mathematics"),
      ...getNcertChapters(10, "Science"),
      ...getNcertChapters(11, "Mathematics"),
      ...getNcertChapters(12, "Mathematics"),
    ];

    expect(allChapters.length).toBe(81);

    const seenCodes = new Set<string>();
    for (const ch of allChapters) {
      expect(seenCodes.has(ch.pdfCode)).toBe(false);
      seenCodes.add(ch.pdfCode);
      expect(ch.pdfUrl).toBe(`https://ncert.nic.in/textbook/pdf/${ch.pdfCode}.pdf`);
    }
  });
});
