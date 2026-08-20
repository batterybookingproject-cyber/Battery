import Link from "next/link";

export default function NotFound() {
  return <main className="not-found"><span className="eyebrow">404 · OFF THE GRID</span><h1>This page has lost its charge.</h1><p>Try a category or head back to the BatteryBooking storefront.</p><Link className="button button-dark" href="/">Back to home <span>↗</span></Link></main>;
}
