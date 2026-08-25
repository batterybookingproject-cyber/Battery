import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";
import { getProductDetail } from "@/lib/catalog/detail";
import { getProductSlugs } from "@/lib/catalog/queries";

export async function generateStaticParams() {
  return (await getProductSlugs()).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) return { title: "Battery not found" };

  const capacity = product.specs.find(s => s.key === "Capacity")?.value ?? "";
  return {
    title: product.title,
    description: `${product.title} — ${capacity}, ${product.warrantyMonths} months warranty. ${product.priceLabel} with free installation in Bengaluru.`,
    keywords: [product.title, product.category, product.brand, "battery", "Bengaluru", "doorstep delivery", "price"].filter((k): k is string => Boolean(k)),
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      title: product.title,
      description: `${capacity} · ${product.warrantyMonths} months warranty`,
      type: "website",
      images: product.images[0] ? [product.images[0].url] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) notFound();

  // Product, Offer and AggregateRating structured data (section 15.1).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    category: product.category,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    description: product.description ?? undefined,
    sku: product.variants[0]?.sku,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: String(product.variants[0]?.price ?? ""),
      availability: product.variants.some(v => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
    aggregateRating: product.ratingCount > 0 ? {
      "@type": "AggregateRating",
      ratingValue: product.ratingAverage,
      reviewCount: product.ratingCount,
    } : undefined,
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetail product={product} />
    </StoreShell>
  );
}
