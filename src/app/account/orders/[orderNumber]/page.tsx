import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { OrderDetail } from "@/components/account/pages";
import { getMyOrder } from "@/lib/account/queries";

export const metadata: Metadata = {
  title: "Order detail",
  description: "Your BatteryBooking order.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const order = await getMyOrder(orderNumber);
  // RLS scopes this to the signed-in customer, so "not yours" and "not found"
  // are indistinguishable here by design.
  if (!order) notFound();

  return (
    <StoreShell>
      <AccountShell page="orders" title={`Order ${order.order_number}`}>
        <OrderDetail order={order}/>
      </AccountShell>
    </StoreShell>
  );
}
