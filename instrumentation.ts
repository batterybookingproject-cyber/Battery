import { isSentryConfigured, sentryOptions } from "@/lib/monitoring/sentry";

/**
 * Server and edge runtime initialisation. Next calls this once per runtime.
 * Sentry is only loaded when a DSN is present, so the dependency stays out of
 * the hot path otherwise.
 */
export async function register() {
  if (!isSentryConfigured) return;

  if (process.env.NEXT_RUNTIME === "nodejs" || process.env.NEXT_RUNTIME === "edge") {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init(sentryOptions);
  }
}

export async function onRequestError(...args: Parameters<typeof import("@sentry/nextjs").captureRequestError>) {
  if (!isSentryConfigured) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
}
