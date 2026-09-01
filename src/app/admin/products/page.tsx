import type { Metadata } from "next";
import { AdminProducts } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Products",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q, status } = await searchParams;
  return <AdminProducts query={q} status={status} />;
}

show car info also what there are ordering