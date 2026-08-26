import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { geo, seoBrands } from "@/lib/site";

export const metadata: Metadata = {
  title: `Battery Deals & Offers — Discounts on Car & Inverter Batteries in ${geo.city}`,
  description: `Save big on genuine ${seoBrands.slice(0, 3).join(", ")} batteries. Clearance deals, exchange offers & seasonal discounts on car, inverter & two-wheeler batteries. Free delivery & installation in ${geo.city}.`,
  alternates: { canonical: "/deals" },
  keywords: [
    `battery offers ${geo.city.toLowerCase()}`,
    `battery discount ${geo.cityAlt.toLowerCase()}`,
    `cheap car battery ${geo.city.toLowerCase()}`,
    `battery exchange offer ${geo.cityAlt.toLowerCase()}`,
    `battery sale ${geo.city.toLowerCase()}`,
    `inverter battery offer`,
  ],
  openGraph: {
    title: `Battery Deals — Best Offers in ${geo.city}`,
    description: `Discounted batteries with exchange offers. Free delivery across ${geo.city}.`,
  },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const filters = await searchParams;
  return <StoreShell><CatalogPage section="deals" filters={filters} /></StoreShell>;
}
