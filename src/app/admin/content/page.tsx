import type { Metadata } from "next";
import { AdminContent } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Content",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminContent/>;
}
