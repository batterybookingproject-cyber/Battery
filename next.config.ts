import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/**
 * Security headers (documentation section 16).
 *
 * The CSP has to allow the third parties the app genuinely uses:
 *  - Razorpay checkout.js, and the iframe it opens to take payment
 *  - Supabase, over both HTTPS and WebSocket (realtime)
 *  - Google Fonts, which globals.css imports
 *
 * 'unsafe-inline' on style-src is required because React sets inline styles
 * (the dashboard chart bars, for one). 'unsafe-inline' on script-src is
 * required by Next.js's inline bootstrap and the JSON-LD blocks.
 */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabaseHost.replace(/^https:/, "wss:");

const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://www.googletagmanager.com https://www.gstatic.com/firebasejs/ https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://apis.google.com https://www.google.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://www.google-analytics.com https://*.ingest.sentry.io https://*.ingest.de.sentry.io https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://www.google.com ${supabaseHost} ${supabaseWs}`.trim(),
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com/recaptcha/ https://batterybooking.firebaseapp.com https://apis.google.com https://www.google.com",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // HSTS is only meaningful over HTTPS; harmless locally.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,

  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },

  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: new URL(supabaseHost).hostname, pathname: "/storage/v1/object/public/**" }]
      : [],
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Never let a proxy or browser cache an authenticated surface.
      {
        source: "/(admin|account|cart|checkout)/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
    ];
  },
};

export default function configureNext(phase: string): NextConfig {
  return {
    ...nextConfig,
    // A production build must not replace the dev server's React bundles or
    // Server Action manifest while a local browser session is still open.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
