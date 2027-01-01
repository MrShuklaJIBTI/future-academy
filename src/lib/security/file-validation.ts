import crypto from "crypto";

export const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

export interface FileValidationSuccess {
  valid: true;
  safeStoragePath: string;
  sanitizedOriginalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface FileValidationError {
  valid: false;
  message: string;
}

export type FileValidationResult = FileValidationSuccess | FileValidationError;

function sanitizeFileBaseName(name: string): string {
  const base = name.replace(/\.[^/.]+$/, "");
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "document";
}

export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // "%PDF-" in ASCII: 0x25 0x50 0x44 0x46 0x2D
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): "image/png" | "image/jpeg" | "image/webp" | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function validatePdfBuffer(
  fileName: string,
  declaredMimeType: string,
  buffer: Uint8Array,
  chapterId: string
): FileValidationResult {
  if (buffer.byteLength <= 0) {
    return { valid: false, message: "Uploaded PDF file is empty." };
  }
  if (buffer.byteLength > MAX_PDF_BYTES) {
    return { valid: false, message: "PDF exceeds the maximum allowed size of 20 MB." };
  }
  const lowerName = fileName.trim().toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return { valid: false, message: "Only .pdf files are permitted." };
  }
  if (declaredMimeType !== "application/pdf") {
    return { valid: false, message: "Invalid MIME type. Expected application/pdf." };
  }
  if (!hasPdfMagicBytes(buffer)) {
    return {
      valid: false,
      message: "File content failed PDF signature verification.",
    };
  }

  const cleanChapter = chapterId.replace(/[^a-zA-Z0-9-]/g, "");
  const baseSlug = sanitizeFileBaseName(fileName);
  const uniqueId = crypto.randomUUID();
  return {
    valid: true,
    safeStoragePath: `chapters/${cleanChapter}/${uniqueId}-${baseSlug}.pdf`,
    sanitizedOriginalName: `${baseSlug}.pdf`,
    mimeType: "application/pdf",
    sizeBytes: buffer.byteLength,
  };
}

export function validateLogoBuffer(
  fileName: string,
  declaredMimeType: string,
  buffer: Uint8Array
): FileValidationResult {
  if (buffer.byteLength <= 0) {
    return { valid: false, message: "Uploaded image file is empty." };
  }
  if (buffer.byteLength > MAX_LOGO_BYTES) {
    return { valid: false, message: "Logo image exceeds the maximum allowed size of 2 MB." };
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    return {
      valid: false,
      message: "Unsupported or invalid image signature. Allowed formats: PNG, JPEG, WebP.",
    };
  }

  if (declaredMimeType && declaredMimeType !== detectedMime) {
    return {
      valid: false,
      message: "Image MIME type does not match actual file content.",
    };
  }

  const extMap: Record<typeof detectedMime, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
  };
  const ext = extMap[detectedMime];
  const baseSlug = sanitizeFileBaseName(fileName);
  const uniqueId = crypto.randomUUID();

  return {
    valid: true,
    safeStoragePath: `logo/${uniqueId}-${baseSlug}.${ext}`,
    sanitizedOriginalName: `${baseSlug}.${ext}`,
    mimeType: detectedMime,
    sizeBytes: buffer.byteLength,
  };
}
