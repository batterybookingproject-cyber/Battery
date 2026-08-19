import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  requiresAuth, isAdminPath, isGuestOnly, rolesForAdminPath,
  isStaff, ADMIN_LOGIN_PATH,
} from "@/lib/auth/roles";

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
  // guards stay out of the way — except over the back office. Without a
  // database there is no session to check, which would leave /admin open to
  // anyone who guessed the URL on a half-configured deployment.
  if (!isSupabaseConfigured) {
    if (isAdminPath(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_LOGIN_PATH;
      url.search = "?error=unconfigured";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const { response, user, supabase } = await updateSession(request);

  const needsAuth = requiresAuth(pathname);
  const adminPath = isAdminPath(pathname);

  if (!user) {
    if (needsAuth || adminPath) {
      const url = request.nextUrl.clone();
      // Staff get the back-office screen, customers the storefront one.
      url.pathname = adminPath ? ADMIN_LOGIN_PATH : "/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    return response;
  }

  // Already signed in as staff: skip the back-office sign-in screen. A signed-in
  // customer is left on it so they can switch to a staff account, rather than
  // being bounced somewhere that does not explain the problem.
  if (pathname === ADMIN_LOGIN_PATH) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.status === "active" && isStaff(profile.role)) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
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
