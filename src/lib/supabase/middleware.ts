import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { supabaseUrl, supabaseAnonKey } from "./config";

/**
 * Refreshes the Supabase auth session on every request and re-writes the
 * cookies onto the response. Without this, server components would eventually
 * read an expired token.
 *
 * Route protection itself is wired up in Stage 3; this stage only establishes
 * the session plumbing.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Do not remove: this call is what actually refreshes the token.
  const { data: { user } } = await supabase.auth.getUser();

  return { response, user, supabase };
}
