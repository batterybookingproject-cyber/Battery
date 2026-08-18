"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { supabaseUrl, supabaseAnonKey } from "./config";

/**
 * Supabase client for browser / client components.
 *
 * Uses the anon key, so every query is subject to Row Level Security. It can
 * never see another customer's rows regardless of what the caller asks for.
 */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
