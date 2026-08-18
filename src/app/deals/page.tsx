import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export const metadata: Metadata = {
  title: "Battery deals and offers",
  description: "Discounted and clearance batteries with exchange offers in Bengaluru.",
  alternates: { canonical: "/deals" },
};

export default function Page() {
  return <StoreShell><CatalogPage section="deals" /></StoreShell>;
}
