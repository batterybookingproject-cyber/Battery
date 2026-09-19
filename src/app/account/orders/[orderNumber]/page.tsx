import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { OrderDetailClient } from "./client";

export const metadata: Metadata = {
  title: "Order detail",
  description: "Your BatteryBooking order.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;

  return (
    <StoreShell>
      <main className="account-page">
        <OrderDetailClient orderNumber={orderNumber} />
      </main>
    </StoreShell>
  );
}
