import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export const metadata: Metadata = {
  title: "Battery brands",
  description: "Amaron, Exide, Luminous, Livguard, Bosch and more — manufacturer-backed batteries.",
  alternates: { canonical: "/brands" },
};

export default function Page() {
  return <StoreShell><CatalogPage section="brands" /></StoreShell>;
}
