import type { Metadata } from "next";
import { AdminStaff } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Staff",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminStaff/>;
}
