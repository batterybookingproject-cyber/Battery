import type { Metadata } from "next";
import { AdminProductEdit } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Edit product",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminProductEdit id={id}/>;
}
