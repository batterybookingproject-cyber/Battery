"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { subscribeToNewsletter, type NewsletterState } from "@/lib/contact/newsletter";

const STORAGE_KEY = "vl_cookie_consent";

/**
 * Cookie consent banner (documentation sections 6.5 and 16).
 *
 * The choice is kept in localStorage rather than a cookie, so declining does
 * not itself set the thing being declined. Nothing non-essential is loaded
 * until a choice is made — analytics reads this key before initialising.
 */
export function CookieConsent() {
  const [decided, setDecided] = useState(true);

  // Read after mount: localStorage does not exist during server rendering, and
  // rendering the banner on the server would flash it for people who already
  // answered.
  useEffect(() => {
    try {
      setDecided(Boolean(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setDecided(true); // storage blocked — do not nag
    }
  }, []);

  if (decided) return null;

  const choose = (value: "accepted" | "declined") => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
      window.dispatchEvent(new CustomEvent("vl:consent", { detail: value }));
    } catch { /* ignore */ }
    setDecided(true);
  };

  return (
    <div className="cookie-banner" role="region" aria-label="Cookie choices">
      <p>
        We use essential cookies to keep you signed in and your cart intact.
        With your consent we also measure how the store is used.{" "}
        <Link href="/privacy-policy">Read the privacy policy</Link>.
      </p>
      <div>
        <button className="button button-light" onClick={() => choose("declined")}>Essential only</button>
        <button className="button button-dark" onClick={() => choose("accepted")}>Accept all</button>
      </div>
    </div>
  );
}

/** Reads the stored choice. Analytics checks this before loading. */
export function hasAnalyticsConsent(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
}

const EMPTY: NewsletterState = {};

/** Footer newsletter signup — previously an inert input. */
export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeToNewsletter, EMPTY);

  if (state.message) {
    return <p className="newsletter-done"><Icon name="check" size={14}/> {state.message}</p>;
  }

  return (
    <form action={action}>
      <div>
        <input name="email" type="email" placeholder="Your email address" aria-label="Email address" required/>
        <button aria-label="Subscribe" disabled={pending}><Icon name="arrow" size={16}/></button>
      </div>
      {state.error && <small className="coupon-error">{state.error}</small>}
    </form>
  );
}
