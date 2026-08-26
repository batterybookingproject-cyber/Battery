import { headers } from "next/headers";

/**
 * Structured security event logging (OWASP A09 — Logging \u0026 Monitoring).
 *
 * Every security-relevant event is logged with a consistent shape so
 * monitoring tools (Sentry, Cloud Logging, etc.) can filter and alert
 * on them. These are console.warn rather than console.log so they
 * surface in production logging pipelines that filter by severity.
 */

export type SecurityEvent =
  | "auth.login_failed"
  | "auth.admin_login_failed"
  | "auth.admin_login_non_staff"
  | "auth.rate_limited"
  | "auth.signup_failed"
  | "auth.password_reset"
  | "webhook.invalid_signature"
  | "cron.invalid_secret";

async function callerIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    return h.get("x-real-ip") ?? "unknown";
  } catch {
    return "unknown";
  }
}

export async function logSecurityEvent(
  event: SecurityEvent,
  details?: Record<string, unknown>,
): Promise<void> {
  const ip = await callerIp();
  const entry = {
    security_event: event,
    ip,
    timestamp: new Date().toISOString(),
    ...details,
  };

  // Structured JSON so log aggregators can parse and alert on it.
  console.warn(`[security] ${JSON.stringify(entry)}`);
}
