import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export const metadata: Metadata = {
  title: "Search batteries",
  description: "Search the Voltloop catalogue by name, SKU or part number.",
  alternates: { canonical: "/search" },
};

export default function Page() {
  return <StoreShell><CatalogPage section="search" /></StoreShell>;
}
