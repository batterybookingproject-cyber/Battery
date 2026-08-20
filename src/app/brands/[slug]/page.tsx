import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = slug.charAt(0).toUpperCase() + slug.slice(1);
  return {
    title: `${name} batteries`,
    description: `Genuine ${name} batteries at BatteryBooking, with warranty, free installation and doorstep delivery.`,
    alternates: { canonical: `/brands/${slug}` },
  };
}

export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  return <StoreShell><CatalogPage section="brands" slug={slug} filters={filters} /></StoreShell>;
}
