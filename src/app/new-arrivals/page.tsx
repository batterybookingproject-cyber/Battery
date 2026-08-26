import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { geo } from "@/lib/site";

export const metadata: Metadata = {
  title: `New Battery Arrivals — Latest Car & Inverter Batteries in ${geo.city}`,
  description: `Check out the latest batteries added to our catalogue. Newest car, inverter, and two-wheeler battery models with the latest technology. Free delivery & installation in ${geo.city}.`,
  alternates: { canonical: "/new-arrivals" },
  keywords: [
    `new battery ${geo.city.toLowerCase()}`,
    `latest car battery models`,
    `new inverter battery launch`,
    `new battery arrivals ${geo.cityAlt.toLowerCase()}`,
  ],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const filters = await searchParams;
  return <StoreShell><CatalogPage section="new-arrivals" filters={filters} /></StoreShell>;
}
