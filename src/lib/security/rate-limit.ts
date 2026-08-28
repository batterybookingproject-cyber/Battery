import { headers } from "next/headers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";

/**
 * Rate limiting for the endpoints named in documentation section 16:
 * login, registration, password reset, checkout and contact.
 *
 * Counters live in Postgres rather than process memory — serverless instances
 * are short-lived and not shared, so an in-memory counter would reset
 * constantly and be trivial to walk around.
 *
 * Fails open. If the limiter itself is broken, sign-in should still work; the
 * alternative is locking every customer out because of an infrastructure
 * problem. Failures are logged.
 */

export const LIMITS = {
  login: { max: 8, windowSeconds: 300 },
  register: { max: 5, windowSeconds: 3600 },
  passwordReset: { max: 5, windowSeconds: 3600 },
  checkout: { max: 20, windowSeconds: 600 },
  contact: { max: 5, windowSeconds: 3600 },
  otp: { max: 3, windowSeconds: 600 },
} as const;

export type LimitName = keyof typeof LIMITS;

/** Best-effort caller identity: the proxy-forwarded client IP. */
export async function callerKey(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

/**
 * Records a hit. Returns true when the caller may proceed.
 *
 * `discriminator` narrows the bucket beyond the IP — passing the email address
 * on login means one person fat-fingering their password cannot lock out
 * everyone else behind the same office NAT.
 */
export async function checkRateLimit(name: LimitName, discriminator?: string): Promise<boolean> {
  if (!isSupabaseConfigured || !hasServiceRole) return true;

  const { max, windowSeconds } = LIMITS[name];
  const bucket = `${name}:${await callerKey()}${discriminator ? `:${discriminator.toLowerCase()}` : ""}`;

  try {
    const admin = createServiceRoleClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_bucket: bucket,
      p_max_hits: max,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error(`[rate-limit] ${name} check failed: ${error.message}`);
      return true;
    }
    return data !== false;
  } catch (error) {
    console.error(`[rate-limit] ${name} check threw:`, error);
    return true;
  }
}

export const TOO_MANY_REQUESTS =
  "Too many attempts. Please wait a few minutes and try again.";
