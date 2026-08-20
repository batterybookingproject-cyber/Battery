import type { Metadata } from "next";
import { AdminCustomers } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Customers",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminCustomers/>;
}
