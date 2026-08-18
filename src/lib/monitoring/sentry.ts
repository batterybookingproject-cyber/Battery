/**
 * Sentry configuration (documentation section 17).
 *
 * Entirely inert without a DSN, so local development and any deployment that
 * has not opted in behave exactly as before.
 */
export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? process.env.SENTRY_DSN ?? "";
export const isSentryConfigured = Boolean(sentryDsn);

export const sentryOptions = {
  dsn: sentryDsn,
  environment: process.env.NODE_ENV,
  // Sample rather than send everything; raise deliberately if you need detail.
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 0,
  // Never ship request bodies or headers: they carry addresses, emails and
  // payment identifiers.
  sendDefaultPii: false,
};
