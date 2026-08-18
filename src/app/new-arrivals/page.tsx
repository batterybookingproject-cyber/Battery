import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export const metadata: Metadata = {
  title: "New arrivals",
  description: "The latest batteries added to the Voltloop catalogue.",
  alternates: { canonical: "/new-arrivals" },
};

export default function Page() {
  return <StoreShell><CatalogPage section="new-arrivals" /></StoreShell>;
}
