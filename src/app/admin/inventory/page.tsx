import type { Metadata } from "next";
import { AdminInventory } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Inventory",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminInventory/>;
}
