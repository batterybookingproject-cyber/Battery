import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getAccountStats, getMyOrders } from "@/lib/account/queries";
import { Overview } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "My account",
  description: "Your BatteryBooking orders, addresses and warranties.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const [stats, orders] = await Promise.all([getAccountStats(), getMyOrders()]);
  return <StoreShell><AccountShell page="overview"><Overview stats={stats} orders={orders}/></AccountShell></StoreShell>;
}
