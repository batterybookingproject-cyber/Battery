import type { Metadata } from "next";
import Link from "next/link";
import { StoreShell } from "@/components/store-shell";
import { Icon, Eyebrow, Breadcrumb } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your BatteryBooking order is confirmed.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;

  // Read back what we can. RLS means a signed-in customer sees their own order;
  // a guest sees only the number they were redirected with.
  let summary: { grand_total: number; status: string; email: string } | null = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("orders")
      .select("grand_total, status, email")
      .eq("order_number", orderNumber)
      .maybeSingle();
    summary = data;
  }

  return (
    <StoreShell>
      <main className="simple-page">
        <Breadcrumb items={["Checkout", "Confirmed"]}/>
        <div className="track-card">
          <Eyebrow>ORDER CONFIRMED</Eyebrow>
          <h1>Thanks — you&apos;re powered up.</h1>
          <p>
            Your order <b>{orderNumber}</b> is confirmed
            {summary ? ` for ${summary.grand_total.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}` : ""}.
            We have emailed the details{summary?.email ? ` to ${summary.email}` : ""}.
          </p>
          <div className="delivery-choice selected">
            <span><Icon name="truck"/></span>
            <div><b>Express installation</b><p>Our technician will call to confirm your slot.</p></div>
            <i>✓</i>
          </div>
          <Link className="button button-dark wide" href="/account/orders">View my orders <Icon name="arrow"/></Link>
          <Link className="continue-shopping" href="/products">← Continue shopping</Link>
        </div>
      </main>
    </StoreShell>
  );
}
