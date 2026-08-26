import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { geo, seoBrands } from "@/lib/site";

export const metadata: Metadata = {
  title: `All Battery Brands — ${seoBrands.join(", ")} & More | ${geo.city}`,
  description: `Shop by brand — genuine batteries from ${seoBrands.join(", ")} and more. Manufacturer-backed warranty, best prices in ${geo.city}, free doorstep delivery & expert installation.`,
  alternates: { canonical: "/brands" },
  keywords: [
    ...seoBrands.map(b => `${b.toLowerCase()} battery ${geo.city.toLowerCase()}`),
    `battery brands ${geo.cityAlt.toLowerCase()}`,
    `best battery brand in india`,
    `authorized battery dealer ${geo.city.toLowerCase()}`,
  ],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const filters = await searchParams;
  return <StoreShell><CatalogPage section="brands" filters={filters} /></StoreShell>;
}
