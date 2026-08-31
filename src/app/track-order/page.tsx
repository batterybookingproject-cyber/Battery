import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { PurchasePage } from "@/components/purchase-page";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Track a BatteryBooking battery order by order number and email.",
  alternates: { canonical: "/track-order" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <StoreShell><PurchasePage page="track-order" error={error} /></StoreShell>;
}
