import type { Metadata } from "next";
import Link from "next/link";
import { StoreShell } from "@/components/store-shell";
import { Icon, Eyebrow, Breadcrumb } from "@/components/ui";

export const metadata: Metadata = {
  title: "Payment failed",
  description: "That payment did not complete.",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <StoreShell>
      <main className="simple-page">
        <Breadcrumb items={["Checkout", "Payment failed"]}/>
        <div className="track-card">
          <Eyebrow>PAYMENT NOT COMPLETED</Eyebrow>
          <h1>That payment didn&apos;t go through.</h1>
          <p>{reason || "No money has been taken. Your cart is exactly as you left it, so you can try again with another method."}</p>
          <Link className="button button-dark wide" href="/checkout">Try again <Icon name="arrow"/></Link>
          <Link className="continue-shopping" href="/cart">← Back to cart</Link>
        </div>
      </main>
    </StoreShell>
  );
}
