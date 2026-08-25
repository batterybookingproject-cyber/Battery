"use client";

/**
 * Last-resort boundary: catches failures in the root layout itself, so it has
 * to render its own <html> and cannot rely on any app styling.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body style={{ margin: 0, fontFamily: "Helvetica, Arial, sans-serif", background: "#f7f3ec", color: "#111827" }}>
        <main style={{ maxWidth: 520, margin: "18vh auto", padding: "0 24px" }}>
          <h1 style={{ fontSize: 28, marginBottom: 10 }}>BatteryBooking is temporarily unavailable.</h1>
          <p style={{ color: "#6b7280", lineHeight: 1.6, fontSize: 15 }}>
            We hit an unexpected problem. Please try again in a moment.
          </p>
          <button
            onClick={reset}
            style={{ marginTop: 18, padding: "12px 20px", border: 0, borderRadius: 8, background: "#111827", color: "#fff", fontSize: 14, cursor: "pointer" }}
          >
            Try again
          </button>
          {error.digest && <p style={{ marginTop: 14, color: "#9ca3af", fontSize: 12 }}>Reference: {error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
