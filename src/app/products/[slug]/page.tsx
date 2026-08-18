import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";
import { getProductBySlug, getProductSlugs } from "@/lib/catalog/queries";

export async function generateStaticParams() {
  return (await getProductSlugs()).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Battery not found" };
  return {
    title: product.name,
    description: `${product.name} — ${product.spec}, ${product.warranty} warranty. ${product.price} with free installation in Bengaluru.`,
    alternates: { canonical: `/products/${slug}` },
    openGraph: { title: product.name, description: `${product.spec} · ${product.warranty} warranty`, type: "website" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    category: product.category,
    description: `${product.spec} · ${product.feature} · ${product.warranty} warranty`,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price.replace(/[^\d]/g, ""),
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetail product={product} />
    </StoreShell>
  );
}
