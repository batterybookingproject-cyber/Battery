import type { Metadata } from "next";
import { AdminInventory } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Inventory",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminInventory/>;
}
