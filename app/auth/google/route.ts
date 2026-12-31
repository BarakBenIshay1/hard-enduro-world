import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { buildLoginRedirect, sanitizeAdminRedirect } from "@/lib/auth/redirects";
import { clearSupabaseOAuthCookies } from "@/lib/supabase/auth";
import { createSupabaseCookieServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // Use a stable route rather than a Next.js Server Action ID, which can
  // become invalid when a user submits an already-open login page after deploy.
  // Reject cross-origin form posts before modifying any OAuth/PKCE cookies.
  const origin = request.nextUrl.origin;
  if (request.headers.get("origin") !== origin) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  let next = "/admin";
  const failure = (reason: string) =>
    NextResponse.redirect(
      new URL(`${buildLoginRedirect(next)}&error=${reason}`, origin),
      303,
    );
  try {
    const formData = await request.formData();
    const destination = formData.get("next");
    next = sanitizeAdminRedirect(typeof destination === "string" ? destination : null);
  } catch {
    return failure("login_failed");
  }

  const callbackUrl = new URL("/auth/callback", origin);
  callbackUrl.searchParams.set("next", next);
  const cookieStore = await cookies();
  clearSupabaseOAuthCookies(cookieStore);
  const supabase = createSupabaseCookieServerClient(cookieStore);
  if (!supabase) return failure("auth_unavailable");

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl.toString(), skipBrowserRedirect: true },
    });
    if (error || !data.url) return failure("login_failed");
    return NextResponse.redirect(data.url, 303);
  } catch {
    return failure("login_failed");
  }
}
