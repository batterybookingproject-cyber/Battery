import type { Metadata } from "next";
import { AdminPincodes } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Pincodes",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return <AdminPincodes query={q}/>;
}
