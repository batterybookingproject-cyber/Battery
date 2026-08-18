import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isStaff, type UserRole } from "./roles";
import type { Tables } from "@/types/database";

export type SessionUser = {
  id: string;
  email: string | null;
  profile: Pick<Tables<"profiles">, "full_name" | "phone" | "role" | "status"> | null;
};

/**
 * The signed-in user plus their profile row, or null.
 *
 * Uses getUser() rather than getSession(): getSession() trusts whatever is in
 * the cookie, while getUser() revalidates the token with the auth server.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role, status")
    .eq("id", user.id)
    .maybeSingle();

  return { id: user.id, email: user.email ?? null, profile: profile ?? null };
}

export async function getUserRole(): Promise<UserRole | null> {
  const user = await getSessionUser();
  return user?.profile?.role ?? null;
}

/** For server components that must have a user; sends guests to sign in. */
export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (user.profile?.status === "blocked") redirect("/login?error=blocked");
  return user;
}

/** For admin server components. Middleware guards first; this is defence in depth. */
export async function requireStaff(returnTo: string, allowed?: UserRole[]): Promise<SessionUser> {
  const user = await requireUser(returnTo);
  const role = user.profile?.role;
  const permitted = allowed ? !!role && allowed.includes(role) : isStaff(role);
  if (!permitted) redirect("/account?error=forbidden");
  return user;
}
