import type { Metadata } from "next";
import { AdminProductNew } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "New product",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminProductNew/>;
}
