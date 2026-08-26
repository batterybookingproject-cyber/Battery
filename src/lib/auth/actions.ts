"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { checkRateLimit, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { logSecurityEvent } from "@/lib/security/log";
import { isStaff } from "@/lib/auth/roles";

export type AuthState = { error?: string; message?: string };

// Client-side validation is never trusted; every action re-validates here
// (documentation section 16).
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const password = z.string().min(8, "Password must be at least 8 characters.");

const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });
const signUpSchema = z.object({
  email,
  password,
  fullName: z.string().trim().min(2, "Enter your name.").max(120),
});
const emailOnlySchema = z.object({ email });
const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine(v => v.password === v.confirm, { message: "Passwords do not match.", path: ["confirm"] });

/**
 * Supabase auth errors reach the customer verbatim otherwise, and some of them
 * are operator language: "email rate limit exceeded" tells a shopper nothing
 * about what to do next, and sounds like they did something wrong.
 */
function authMessage(raw: string): string {
  const text = raw.toLowerCase();
  if (text.includes("rate limit") || text.includes("too many")) {
    return "Too many emails have been sent recently. Wait a few minutes and try again, or sign in with your password.";
  }
  if (text.includes("already registered") || text.includes("already been registered")) {
    return "That email already has an account. Try signing in instead.";
  }
  if (text.includes("invalid") && text.includes("email")) {
    return "That email address does not look right.";
  }
  if (text.includes("provider is not enabled")) {
    return "That sign-in method is not available yet.";
  }
  if (text.includes("password")) return raw;
  return "That did not work. Please try again in a moment.";
}

function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the details you entered.";
}

/** Absolute origin for building OAuth and email redirect targets. */
async function origin(): Promise<string> {
  const h = await headers();
  const forwardedHost = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${forwardedHost}`;
}

function safeNext(next: FormDataEntryValue | null): string {
  const value = typeof next === "string" ? next : "";
  // Only same-site relative paths, so a crafted ?next= cannot bounce the user
  // to an external site after login.
  return value.startsWith("/") && !value.startsWith("//") ? value : "/account";
}

// ---------------------------------------------------------------------------

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  // Bucketed per IP + email so one person mistyping cannot lock out an office.
  if (!await checkRateLimit("login", parsed.data.email)) {
    await logSecurityEvent("auth.rate_limited", { email: parsed.data.email, flow: "login" });
    return { error: TOO_MANY_REQUESTS };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Deliberately vague: distinguishing "no such account" from "wrong password"
  // lets an attacker enumerate registered emails.
  if (error) {
    await logSecurityEvent("auth.login_failed", { email: parsed.data.email });
    return { error: "That email and password combination did not work." };
  }

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

/**
 * Back-office sign in (documentation section 12.2).
 *
 * Authenticating is not enough here: a plain customer has valid credentials but
 * no business in the admin panel, so the profile role is checked before the
 * session is allowed to stand. Failing that check signs them back out rather
 * than leaving a half-privileged session behind, which would otherwise bounce
 * them between /admin and /account on every navigation.
 */
export async function signInToAdmin(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (!await checkRateLimit("login", parsed.data.email)) {
    await logSecurityEvent("auth.rate_limited", { email: parsed.data.email, flow: "admin_login" });
    return { error: TOO_MANY_REQUESTS };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await logSecurityEvent("auth.admin_login_failed", { email: parsed.data.email });
    return { error: "That email and password combination did not work." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.status !== "active" || !isStaff(profile.role)) {
    await logSecurityEvent("auth.admin_login_non_staff", { email: parsed.data.email, role: profile?.role });
    await supabase.auth.signOut();
    // Same wording as a bad password: whether an address belongs to a staff
    // member is not something an anonymous visitor should be able to probe.
    return { error: "That email and password combination did not work." };
  }

  revalidatePath("/", "layout");

  const next = safeNext(formData.get("next"));
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (!await checkRateLimit("register")) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/account`,
    },
  });
  if (error) return { error: authMessage(error.message) };

  return { message: "Check your inbox to confirm your email address." };
}

export async function sendMagicLink(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = emailOnlySchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (!await checkRateLimit("login", parsed.data.email)) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${await origin()}/auth/confirm?next=/account` },
  });
  if (error) return { error: authMessage(error.message) };

  return { message: "We sent you a sign-in link. Check your inbox." };
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = emailOnlySchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (!await checkRateLimit("passwordReset", parsed.data.email)) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/confirm?next=/reset-password`,
  });

  // Always the same answer, whether or not the address exists.
  return { message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "This reset link has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authMessage(error.message) };

  revalidatePath("/", "layout");
  redirect("/account");
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  if (!isSupabaseConfigured) redirect("/login?error=unconfigured");

  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Sign out of the back office.
 *
 * Same as signOut but returns to the admin sign-in screen rather than the
 * storefront, since that is where a staff member wants to end up — and it is
 * the only route that shows the 'you have been signed out' notice.
 */
export async function signOutFromAdmin(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/admin/login?error=signedout");
}
