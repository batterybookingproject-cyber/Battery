import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Which third-party sign-in providers are switched on for this project.
 *
 * The app cannot enable a provider — that is done in the Supabase dashboard
 * with credentials from the provider itself — but it can avoid offering a
 * button that is guaranteed to fail. Attempting a disabled provider returns a
 * generic OAuth error, which reads to the customer as "try again" when trying
 * again will never help.
 *
 * The settings endpoint is public and needs only the anon key.
 */
export type AuthProviders = { google: boolean };

const NONE: AuthProviders = { google: false };

export async function enabledProviders(): Promise<AuthProviders> {
  if (!isSupabaseConfigured) return NONE;

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      // Provider configuration changes rarely, and a slow auth service should
      // not slow down the login page on every request.
      next: { revalidate: 300 },
    });
    if (!response.ok) return NONE;

    const settings = await response.json();
    return { google: Boolean(settings?.external?.google) };
  } catch {
    // Never let this check stop the page rendering; email sign-in still works.
    return NONE;
  }
}
