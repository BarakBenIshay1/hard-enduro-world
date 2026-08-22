import { NextResponse, type NextRequest } from "next/server";
import { buildLoginRedirect } from "@/lib/auth/redirects";
import { isAdminMediaUploadRequest } from "@/lib/admin/media-upload";
import { hasSupabaseAuthCookie } from "@/lib/supabase/cookies";

export function middleware(request: NextRequest) {
  const requestedPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;

  if (isBlockedPublicEventPath(request.nextUrl.pathname)) {
    return new NextResponse("Route not found", { status: 404 });
  }

  if (!request.nextUrl.pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  if (!hasSupabaseAuthCookie(request.cookies.getAll())) {
    if (isAdminMediaUploadRequest(request.method, request.nextUrl.pathname)) {
      return NextResponse.json(
        { error: "session-expired", message: "Session expired. Please sign in again." },
        { status: 401 },
      );
    }

    return NextResponse.redirect(new URL(buildLoginRedirect(requestedPath), request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-admin-request-url", requestedPath);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/admin/:path*", "/events/:path*"],
};

function isBlockedPublicEventPath(pathname: string) {
  const match = pathname.match(/^\/events\/([^/]+)$/);
  const slug = match?.[1]?.toLowerCase();

  return Boolean(
    slug &&
    (slug.startsWith("demo-") ||
      slug.startsWith("sample-") ||
      slug.includes("placeholder")),
  );
}
