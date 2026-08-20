import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export const metadata: Metadata = {
  title: "New arrivals",
  description: "The latest batteries added to the BatteryBooking catalogue.",
  alternates: { canonical: "/new-arrivals" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const filters = await searchParams;
  return <StoreShell><CatalogPage section="new-arrivals" filters={filters} /></StoreShell>;
}
