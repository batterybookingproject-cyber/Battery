import type { Metadata } from "next";
import { AdminFitment } from "@/components/admin/fitment-module";

export const metadata: Metadata = {
  title: "Fitment",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminFitment/>;
}
