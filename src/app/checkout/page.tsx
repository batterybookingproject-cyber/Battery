import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { PurchasePage } from "@/components/purchase-page";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your BatteryBooking battery order.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><PurchasePage page="checkout" /></StoreShell>;
}
