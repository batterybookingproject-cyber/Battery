import type { Metadata } from "next";
import { AdminCategories } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Categories",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminCategories/>;
}
