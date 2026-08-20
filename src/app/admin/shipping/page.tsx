import type { Metadata } from "next";
import { AdminShipping } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Shipping",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminShipping/>;
}
