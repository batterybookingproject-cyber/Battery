import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { collectionCategories } from "@/data/fitment";

export function generateStaticParams() {
  return Object.keys(collectionCategories).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = slug.replace(/-/g, " ");
  return {
    title: name.charAt(0).toUpperCase() + name.slice(1),
    description: `Shop ${name} at BatteryBooking — genuine batteries with free installation and old battery exchange in Bengaluru.`,
    alternates: { canonical: `/collections/${slug}` },
  };
}

export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  return <StoreShell><CatalogPage section="collections" slug={slug} filters={filters} /></StoreShell>;
}
