import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { siteUrl, geo, seoBrands } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = slug.charAt(0).toUpperCase() + slug.slice(1);
  return {
    title: `${name} Batteries — Price List, Warranty & Free Delivery in ${geo.city}`,
    description: `Buy genuine ${name} batteries online in ${geo.city}. Full range of car, inverter & two-wheeler batteries. Best price guarantee, ${name} authorized warranty, free doorstep delivery & expert installation. Old battery exchange accepted.`,
    alternates: { canonical: `/brands/${slug}` },
    keywords: [
      `${name.toLowerCase()} battery price`,
      `${name.toLowerCase()} battery ${geo.city.toLowerCase()}`,
      `${name.toLowerCase()} car battery price`,
      `${name.toLowerCase()} inverter battery price`,
      `${name.toLowerCase()} battery dealer ${geo.cityAlt.toLowerCase()}`,
      `${name.toLowerCase()} battery shop near me`,
      `buy ${name.toLowerCase()} battery online`,
    ],
    openGraph: {
      title: `${name} Batteries — Authorized Dealer in ${geo.city}`,
      description: `Full range of ${name} car, inverter & two-wheeler batteries with warranty.`,
      url: `${siteUrl}/brands/${slug}`,
    },
  };
}

export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);

  const name = slug.charAt(0).toUpperCase() + slug.slice(1);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Brands", item: `${siteUrl}/brands` },
      { "@type": "ListItem", position: 3, name: `${name} Batteries` },
    ],
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CatalogPage section="brands" slug={slug} filters={filters} />
    </StoreShell>
  );
}
