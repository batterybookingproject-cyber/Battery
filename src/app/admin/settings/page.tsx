import type { Metadata } from "next";
import { AdminPending } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Settings",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPending title="Settings" note="Store settings live in the store_settings table, readable by staff and writable by a super admin. The form is still to be built."/>;
}
