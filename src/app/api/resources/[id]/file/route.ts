import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { jsonError } from "@/lib/security/http";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const uuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return jsonError("File storage is not configured.", 503);
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`pdf-download:${ip}`, 60, 5 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many file requests. Please try again shortly.", 429);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid resource identifier.", 400);
  }

  const adminClient = createAdminSupabaseClient();
  const { data: resource, error } = await adminClient
    .from("study_resources")
    .select(
      "id, title, file_path, file_name, mime_type, is_published, chapter_id, chapters(is_published)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !resource || !resource.file_path) {
    return jsonError("Study resource file not found.", 404);
  }

  const chapterData = Array.isArray(resource.chapters)
    ? resource.chapters[0]
    : resource.chapters;
  const isPubliclyPublished =
    resource.is_published === true && chapterData?.is_published === true;

  if (!isPubliclyPublished) {
    const adminCtx = await getAuthenticatedAdmin();
    if (!adminCtx) {
      return jsonError("Study resource not found.", 404);
    }
  }

  const { data: fileBlob, error: downloadError } = await adminClient.storage
    .from("study-materials")
    .download(resource.file_path);

  if (downloadError || !fileBlob) {
    return jsonError("PDF file could not be retrieved from storage.", 404);
  }

  const { searchParams } = new URL(request.url);
  const isDownload = searchParams.get("download") === "1";
  const safeFileName = (resource.file_name || "study-material.pdf").replace(
    /[^a-zA-Z0-9._-]/g,
    "-"
  );

  const arrayBuffer = await fileBlob.arrayBuffer();

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeFileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}
