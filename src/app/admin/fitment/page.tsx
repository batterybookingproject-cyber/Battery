import type { Metadata } from "next";
import { AdminPending } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Fitment",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPending title="Fitment" note="Vehicle master data and product compatibility are seeded and already power the storefront finder. The bulk CSV editor for maintaining them is still to be built."/>;
}
