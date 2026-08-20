import type { Metadata } from "next";
import { AdminOrderDetail } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Order",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  return <AdminOrderDetail orderNumber={orderNumber}/>;
}
