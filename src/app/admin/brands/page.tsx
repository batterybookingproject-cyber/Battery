import type { Metadata } from "next";
import { AdminBrands } from "@/components/admin/catalog-modules";

export const metadata: Metadata = {
  title: "Brands",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminBrands/>;
}
