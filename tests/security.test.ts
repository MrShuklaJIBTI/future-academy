import { describe, expect, it, beforeEach } from "vitest";
import {
  MAX_LOGO_BYTES,
  MAX_PDF_BYTES,
  validateLogoBuffer,
  validatePdfBuffer,
} from "@/lib/security/file-validation";
import {
  sanitizeExternalUrl,
  sanitizeMapsEmbedUrl,
  verifySameOrigin,
} from "@/lib/security/http";
import {
  checkRateLimit,
  resetRateLimitBucketsForTest,
} from "@/lib/security/rate-limit";

describe("Security helpers", () => {
  beforeEach(() => {
    resetRateLimitBucketsForTest();
  });

  it("validates PDF magic bytes and sanitizes path traversal filenames", () => {
    const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const res = validatePdfBuffer(
      "../../evil script?.pdf",
      "application/pdf",
      validPdf,
      "11111111-1111-4111-8111-111111111111"
    );
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.safeStoragePath.startsWith("chapters/11111111-1111-4111-8111-111111111111/")).toBe(true);
      expect(res.safeStoragePath.includes("..")).toBe(false);
      expect(res.sanitizedOriginalName).toBe("evil-script.pdf");
    }

    const fakePdf = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]); // MZ executable header
    const rejected = validatePdfBuffer(
      "malware.pdf",
      "application/pdf",
      fakePdf,
      "11111111-1111-4111-8111-111111111111"
    );
    expect(rejected.valid).toBe(false);

    const oversized = new Uint8Array(MAX_PDF_BYTES + 1);
    oversized.set(validPdf, 0);
    expect(
      validatePdfBuffer(
        "huge.pdf",
        "application/pdf",
        oversized,
        "11111111-1111-4111-8111-111111111111"
      ).valid
    ).toBe(false);
  });

  it("validates raster logo signatures and rejects SVG/oversized logos", () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateLogoBuffer("logo.png", "image/png", pngBytes).valid).toBe(true);
    expect(validateLogoBuffer("logo.png", "image/jpeg", pngBytes).valid).toBe(false);

    const svgBytes = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    expect(validateLogoBuffer("logo.svg", "image/svg+xml", svgBytes).valid).toBe(false);

    const oversizedPng = new Uint8Array(MAX_LOGO_BYTES + 1);
    oversizedPng.set(pngBytes, 0);
    expect(validateLogoBuffer("big.png", "image/png", oversizedPng).valid).toBe(false);
  });

  it("enforces rate limiting per key and window", () => {
    const now = 1_000_000;
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000, now + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("login:1.2.3.4", 2, 60_000, now + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const afterWindow = checkRateLimit("login:1.2.3.4", 2, 60_000, now + 61_000);
    expect(afterWindow.allowed).toBe(true);
  });

  it("enforces same-origin verification and URL sanitization", () => {
    const crossOriginPost = new Request("https://academy.example/api/enquiries", {
      method: "POST",
      headers: {
        host: "academy.example",
        origin: "https://attacker.example",
      },
    });
    expect(verifySameOrigin(crossOriginPost)).toBe(false);

    const sameOriginPost = new Request("https://academy.example/api/enquiries", {
      method: "POST",
      headers: {
        host: "academy.example",
        origin: "https://academy.example",
      },
    });
    expect(verifySameOrigin(sameOriginPost)).toBe(true);

    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("https://ncert.nic.in/textbook.php")).toBe(
      "https://ncert.nic.in/textbook.php"
    );
    expect(sanitizeMapsEmbedUrl("https://www.google.com/maps/embed?pb=123")).toBe(
      "https://www.google.com/maps/embed?pb=123"
    );
    expect(sanitizeMapsEmbedUrl("https://evil.com/maps/embed")).toBeNull();
  });
});
