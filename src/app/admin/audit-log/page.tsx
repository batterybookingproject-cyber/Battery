import type { Metadata } from "next";
import { AdminAuditLog } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Audit log",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminAuditLog/>;
}
