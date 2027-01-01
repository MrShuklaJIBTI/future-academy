import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured } from "@/lib/env";

function applySecurityHeaders(
  response: NextResponse,
  options?: { allowSameOriginFrame?: boolean }
): NextResponse {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? (() => {
        try {
          return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
        } catch {
          return "";
        }
      })()
    : "";

  const frameAncestors = options?.allowSameOriginFrame
    ? "frame-ancestors 'self'"
    : "frame-ancestors 'none'";

  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseOrigin} https://*.supabase.co`,
    "font-src 'self' data:",
    `connect-src 'self' ${supabaseOrigin} https://*.supabase.co`,
    "frame-src 'self' https://www.google.com https://maps.google.com",
    "object-src 'self' blob:",
    "base-uri 'self'",
    "form-action 'self'",
    frameAncestors,
  ].join("; ");

  response.headers.set(
    "X-Frame-Options",
    options?.allowSameOriginFrame ? "SAMEORIGIN" : "DENY"
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Content-Security-Policy", cspDirectives);
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const allowSameOriginFrame = /^\/api\/resources\/[^/]+\/file$/.test(pathname);

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (!isSupabaseConfigured()) {
    return applySecurityHeaders(response, { allowSameOriginFrame });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session cookie for admin pages and admin API routes; actual admin role enforcement happens in requireAdminPage/requireAdminApi.
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && pathname.startsWith("/admin") && pathname !== "/admin/login") {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      return applySecurityHeaders(NextResponse.redirect(loginUrl), {
        allowSameOriginFrame,
      });
    }
  }

  return applySecurityHeaders(response, { allowSameOriginFrame });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
