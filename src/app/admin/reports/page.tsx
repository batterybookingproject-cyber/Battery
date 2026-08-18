import type { Metadata } from "next";
import { AdminPending } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Reports",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPending title="Reports" note="The overview carries live revenue, order and top-product figures. Exportable period reports are still to be built."/>;
}
