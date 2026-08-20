import type { Metadata } from "next";
import { AdminOrders } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Orders",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q, status } = await searchParams;
  return <AdminOrders query={q} status={status}/>;
}
