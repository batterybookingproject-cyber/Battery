import type { Metadata } from "next";
import { AdminReturns } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Returns",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminReturns/>;
}
