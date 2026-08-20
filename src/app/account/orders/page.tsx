import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getMyOrders } from "@/lib/account/queries";
import { OrderList } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "My orders",
  description: "Your BatteryBooking order history.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const orders = await getMyOrders();
  return <StoreShell><AccountShell page="orders"><OrderList orders={orders}/></AccountShell></StoreShell>;
}
