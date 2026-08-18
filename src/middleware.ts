import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requiresAuth, isAdminPath, isGuestOnly, rolesForAdminPath } from "@/lib/auth/roles";

/**
 * Refreshes the auth session on every matched request, then applies route
 * guards (documentation section 12).
 *
 * The database is the real authorisation boundary — RLS blocks the data even
 * if someone reaches a page. This layer exists so people are redirected
 * somewhere sensible instead of landing on an empty screen.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Before the backend is provisioned the storefront must still work, so the
  // guards stay out of the way entirely.
  if (!isSupabaseConfigured) return NextResponse.next();

  const { response, user, supabase } = await updateSession(request);

  const needsAuth = requiresAuth(pathname);
  const adminPath = isAdminPath(pathname);

  if (!user) {
    if (needsAuth || adminPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    return response;
  }

  // Signed in: keep them out of the sign-in screens.
  if (isGuestOnly(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/account";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (adminPath) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .maybeSingle();

    const allowed = rolesForAdminPath(pathname);
    const permitted =
      profile?.status === "active" && !!profile.role && allowed.includes(profile.role);

    if (!permitted) {
      const url = request.nextUrl.clone();
      url.pathname = "/account";
      url.search = "?error=forbidden";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and image files. Auth callback routes
     * are excluded too — they establish the session themselves and must not
     * be redirected before they can run.
     */
    "/((?!_next/static|_next/image|favicon.ico|auth/callback|auth/confirm|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
