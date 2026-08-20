import type { Metadata } from "next";
import { AdminEnquiries } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Enquiries",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminEnquiries/>;
}
