import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { PurchasePage } from "@/components/purchase-page";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the batteries in your cart before checkout.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><PurchasePage page="cart" /></StoreShell>;
}
