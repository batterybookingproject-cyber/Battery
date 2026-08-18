import type { Metadata } from "next";
import { AdminTax } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Tax",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminTax/>;
}
