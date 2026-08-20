import type { Metadata } from "next";
import { AdminSettings } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Settings",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSettings/>;
}
