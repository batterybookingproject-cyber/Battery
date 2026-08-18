import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { supabaseUrl, supabaseAnonKey } from "./config";

/**
 * Supabase client for server components, route handlers and server actions.
 *
 * Still the anon key, so RLS applies — this is the client to reach for by
 * default. The signed-in user is read from the request cookies.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Session refresh is handled by middleware instead, so this is safe
            // to ignore.
          }
        },
      },
    },
  );
}

/**
 * Anon client with no cookie access, for build-time and static contexts —
 * generateStaticParams, sitemap.ts and anything else that runs outside a
 * request scope where `cookies()` would throw.
 *
 * Still the anon key, so RLS applies and only public catalogue data is
 * readable. There is no session here by design.
 */
export function createStaticClient() {
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: { getAll: () => [], setAll: () => {} },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Service-role client. Bypasses Row Level Security entirely.
 *
 * Only for trusted server-side work that RLS deliberately blocks: creating
 * orders, recording verified payments, adjusting stock, writing audit rows,
 * managing staff roles (see documentation section 12.3).
 *
 * Never import this into a client component and never expose the key to the
 * browser — it is intentionally not prefixed with NEXT_PUBLIC_.
 */
export function createServiceRoleClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local — server-side only.",
    );
  }

  return createServerClient<Database>(
    supabaseUrl,
    key,
    {
      cookies: { getAll: () => [], setAll: () => {} },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
