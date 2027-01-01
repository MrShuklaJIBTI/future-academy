import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/env";

export function jsonOk<T>(data: T, status = 200, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function jsonError(
  message: string,
  status = 400,
  details?: Record<string, string[] | string>,
  headers?: HeadersInit
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: {
        message,
        ...(details ? { details } : {}),
      },
    },
    { status, headers }
  );
}

/**
 * Validates Origin/Referer against the request host or configured NEXT_PUBLIC_SITE_URL
 * to defend state-changing endpoints against cross-site request forgery.
 */
export function verifySameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  const allowedOrigins = new Set<string>();
  if (host) {
    allowedOrigins.add(`https://${host}`);
    allowedOrigins.add(`http://${host}`);
  }
  try {
    const siteOrigin = new URL(getSiteUrl()).origin;
    allowedOrigins.add(siteOrigin);
  } catch {
    // Ignore invalid site URL fallback
  }

  if (origin) {
    return allowedOrigins.has(origin);
  }

  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // Allow non-browser API clients (e.g., future mobile app) when using explicit Bearer auth,
  // or allow same-origin server calls without Origin only if Sec-Fetch-Site is absent/same-origin.
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  return true;
}

export function sanitizeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeMapsEmbedUrl(rawUrl: string | null | undefined): string | null {
  const url = sanitizeExternalUrl(rawUrl);
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    const isGoogleMapsHost =
      parsed.hostname === "www.google.com" ||
      parsed.hostname === "maps.google.com" ||
      parsed.hostname === "google.com";
    if (!isGoogleMapsHost) return null;
    if (!parsed.pathname.startsWith("/maps")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
