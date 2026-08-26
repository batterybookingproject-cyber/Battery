import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { CatalogPage } from "@/components/catalog-page";
import { collectionCategories } from "@/data/fitment";
import { siteUrl, geo, seoBrands } from "@/lib/site";

export function generateStaticParams() {
  return Object.keys(collectionCategories).map(slug => ({ slug }));
}

/** Collection-specific SEO copy for high-intent search terms. */
const collectionSeo: Record<string, { title: string; description: string; keywords: string[] }> = {
  "car-batteries": {
    title: `Car Batteries — Buy Online at Best Price in ${geo.city}`,
    description: `Buy genuine car batteries from ${seoBrands.slice(0, 4).join(", ")} starting ₹3,499. Fits Maruti, Hyundai, Tata, Honda, Toyota & all brands. Free 2-hour doorstep delivery & installation in ${geo.city}. 36–72 month warranty. Old battery exchange available.`,
    keywords: [
      `car battery price ${geo.city.toLowerCase()}`, `buy car battery online ${geo.cityAlt.toLowerCase()}`,
      `best car battery ${geo.city.toLowerCase()}`, `car battery replacement ${geo.cityAlt.toLowerCase()}`,
      `car battery home delivery ${geo.city.toLowerCase()}`, `car battery installation near me`,
      ...seoBrands.map(b => `${b.toLowerCase()} car battery price`),
    ],
  },
  "inverter-batteries": {
    title: `Inverter Batteries — Buy Online with Free Delivery in ${geo.city}`,
    description: `Shop inverter & UPS batteries from Luminous, Exide, Amaron & Livguard. Tall tubular & flat plate from ₹6,999. Free delivery, installation & old battery exchange across ${geo.city}. 24–60 month warranty.`,
    keywords: [
      `inverter battery price ${geo.city.toLowerCase()}`, `buy inverter battery online ${geo.cityAlt.toLowerCase()}`,
      `tall tubular battery price`, `luminous battery price ${geo.city.toLowerCase()}`,
      `ups battery ${geo.cityAlt.toLowerCase()}`, `inverter battery for home`,
      `best inverter battery ${geo.city.toLowerCase()}`,
    ],
  },
  "two-wheeler-batteries": {
    title: `Two-Wheeler & Bike Batteries — Buy Online in ${geo.city}`,
    description: `Genuine two-wheeler batteries for all bikes & scooters. Fits Honda, TVS, Bajaj, Royal Enfield & more. Starting ₹899 with free delivery across ${geo.city}. 12–24 month warranty.`,
    keywords: [
      `bike battery price ${geo.city.toLowerCase()}`, `two wheeler battery ${geo.cityAlt.toLowerCase()}`,
      `scooty battery price`, `activa battery price ${geo.city.toLowerCase()}`,
      `royal enfield battery price`, `bullet battery ${geo.cityAlt.toLowerCase()}`,
    ],
  },
  "solar-batteries": {
    title: `Solar Batteries — Buy Online for Home & Commercial in ${geo.city}`,
    description: `Solar batteries for home and commercial installations in ${geo.city}. Deep cycle, lithium & tubular options from top brands. Free delivery & expert installation.`,
    keywords: [
      `solar battery price ${geo.city.toLowerCase()}`, `solar battery for home ${geo.cityAlt.toLowerCase()}`,
      `lithium solar battery price`, `deep cycle battery ${geo.city.toLowerCase()}`,
    ],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const seo = collectionSeo[slug];
  const name = slug.replace(/-/g, " ");
  const displayName = name.charAt(0).toUpperCase() + name.slice(1);

  return {
    title: seo?.title ?? `${displayName} — Buy Online in ${geo.city}`,
    description: seo?.description ?? `Shop ${name} at BatteryBooking — genuine batteries with free installation and old battery exchange in ${geo.city}.`,
    alternates: { canonical: `/collections/${slug}` },
    keywords: seo?.keywords ?? [`${name} ${geo.city.toLowerCase()}`, `buy ${name} online`],
    openGraph: {
      title: seo?.title ?? `${displayName} — Best Prices in ${geo.city}`,
      description: seo?.description?.substring(0, 150),
      url: `${siteUrl}/collections/${slug}`,
    },
  };
}

export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; capacity?: string; minPrice?: string; maxPrice?: string; inStock?: string; sort?: string }> }) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);

  const name = slug.replace(/-/g, " ");
  const displayName = name.charAt(0).toUpperCase() + name.slice(1);

  // BreadcrumbList for collection pages.
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Products", item: `${siteUrl}/products` },
      { "@type": "ListItem", position: 3, name: displayName },
    ],
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CatalogPage section="collections" slug={slug} filters={filters} />
    </StoreShell>
  );
}
