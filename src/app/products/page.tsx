import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { geo, seoBrands } from "@/lib/site";

export const metadata: Metadata = {
  title: `All Batteries — Car, Inverter, Two-Wheeler & Solar | Buy Online in ${geo.city}`,
  description: `Browse 100+ genuine batteries from ${seoBrands.join(", ")} & more. Car batteries from ₹3,499, inverter batteries from ₹6,999. Free doorstep delivery & installation across ${geo.city}. Compare prices, check compatibility & order online.`,
  alternates: { canonical: "/products" },
  keywords: [
    `battery shop ${geo.city.toLowerCase()}`,
    `buy battery online ${geo.cityAlt.toLowerCase()}`,
    `car battery price ${geo.city.toLowerCase()}`,
    `inverter battery price ${geo.city.toLowerCase()}`,
    `battery store near me ${geo.cityAlt.toLowerCase()}`,
    ...seoBrands.map(b => `${b.toLowerCase()} battery price`),
  ],
  openGraph: {
    title: `All Batteries — Best Prices in ${geo.city}`,
    description: `${seoBrands.slice(0, 3).join(", ")} & more. Free delivery & installation.`,
  },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const filters = await searchParams;
  return <StoreShell><CatalogPage section="products" filters={filters} /></StoreShell>;
}
