import type { Metadata } from "next";
import { AdminReviews } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Reviews",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminReviews/>;
}
