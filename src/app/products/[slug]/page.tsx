import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";
import { products } from "@/data/catalog";
import { slugify } from "@/lib/format";

// Same lookup the catch-all route used, so existing product links keep resolving.
function findProduct(slug: string) {
  return products.find(product => slug.includes(product.name.toLowerCase().split(" ")[0])) || products[0];
}

export function generateStaticParams() {
  return products.map(product => ({ slug: slugify(product.name) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = findProduct(slug);
  return {
    title: product.name,
    description: `${product.name} — ${product.spec}, ${product.warranty} warranty. ${product.price} with free installation in Bengaluru.`,
    alternates: { canonical: `/products/${slug}` },
    openGraph: { title: product.name, description: `${product.spec} · ${product.warranty} warranty`, type: "website" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = findProduct(slug);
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
