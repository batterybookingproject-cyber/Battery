import type { Metadata } from "next";
import { AdminSubscribers } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Subscribers",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSubscribers/>;
}
