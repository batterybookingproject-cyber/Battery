/**
 * Supabase connection settings.
 *
 * The project may not be provisioned yet, so nothing here throws on import.
 * Callers check `isSupabaseConfigured` first and degrade gracefully — the
 * storefront must keep rendering before the database exists.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * The service-role key lives only on the server and is a separate setting from
 * the anon key. Anything that writes orders, payments or stock needs it, so
 * those paths check this rather than assuming isSupabaseConfigured covers it.
 */
export const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Shown wherever a sign-in path is reached before the backend exists. */
export const NOT_CONFIGURED_MESSAGE =
  "Accounts are not connected yet. Add your Supabase keys to .env.local to enable sign in.";
