"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Route-level error boundary (documentation section 6.4, item 41).
 *
 * Deliberately shows nothing about the underlying failure: an error message
 * from a database or gateway can name tables, columns or keys. The digest is
 * enough to find it in the server logs.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[route error]", error.digest ?? "", error.message);
  }, [error]);

  return (
    <main className="not-found">
      <span className="eyebrow">SOMETHING TRIPPED</span>
      <h1>That didn&apos;t go to plan.</h1>
      <p>
        Our end had a problem loading this page. Nothing you did caused it, and
        your cart is untouched.
      </p>
      <div className="error-actions">
        <button className="button button-dark" onClick={reset}>Try again</button>
        <Link className="button button-light" href="/">Back to the shop</Link>
      </div>
      {error.digest && <small className="error-digest">Reference: {error.digest}</small>}
    </main>
  );
}
