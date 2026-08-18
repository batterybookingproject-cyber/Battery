import { isSentryConfigured, sentryOptions } from "@/lib/monitoring/sentry";

/** Browser-side error capture, only when a DSN is configured. */
if (isSentryConfigured) {
  import("@sentry/nextjs").then(Sentry => {
    Sentry.init({ ...sentryOptions, replaysOnErrorSampleRate: 0, replaysSessionSampleRate: 0 });
  });
}

export const onRouterTransitionStart = () => {};
