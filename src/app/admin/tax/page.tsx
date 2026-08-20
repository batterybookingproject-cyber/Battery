import type { Metadata } from "next";
import { AdminTax } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Tax",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminTax/>;
}
