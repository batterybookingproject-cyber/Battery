import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  isAdminPath, rolesForAdminPath,
  isStaff, ADMIN_LOGIN_PATH,
} from "@/lib/auth/roles";

/**
 * Refreshes the auth session on every matched request, then applies route
 * guards for admin pages only.
 *
 * Customer storefront (including checkout) is fully open — no sign-in
 * required. Phone + WhatsApp OTP verification is handled inline at checkout.
 * Admin routes still require email/password authentication.
 */
export async function middleware(request: NextRequest) {
  try {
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

    const adminPath = isAdminPath(pathname);

    // Non-admin routes: no auth required. Just refresh the session if present.
    if (!adminPath) return response;

    // ── Admin routes below ──────────────────────────────────────────────

    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_LOGIN_PATH;
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }

    // Already signed in as staff: skip the back-office sign-in screen.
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

    // Check admin role permissions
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
      url.pathname = "/";
      url.search = "?error=forbidden";
      return NextResponse.redirect(url);
    }

    return response;
  } catch (err) {
    // If middleware fails (Supabase down, network timeout, etc.), let the
    // request through rather than showing a 500 to every visitor.
    console.error("[middleware] Unhandled error, passing request through:", err);
    return NextResponse.next();
  }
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
