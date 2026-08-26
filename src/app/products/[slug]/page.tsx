import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";
import { getProductDetail } from "@/lib/catalog/detail";
import { getProductSlugs } from "@/lib/catalog/queries";
import { siteUrl, siteName, geo, siteTagline } from "@/lib/site";

export async function generateStaticParams() {
  return (await getProductSlugs()).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) return { title: "Battery not found" };

  const capacity = product.specs.find(s => s.key === "Capacity")?.value ?? "";
  const price = product.variants[0]?.price ?? 0;
  const brand = product.brand ?? "Genuine";

  const title = `${product.title} — ₹${price.toLocaleString("en-IN")} | Buy Online in ${geo.city}`;
  const description = `Buy ${product.title} at ₹${price.toLocaleString("en-IN")}. ${capacity ? `${capacity}, ` : ""}${product.warrantyMonths} months warranty. Free doorstep delivery & installation in ${geo.city}. ${brand} authorized. Old battery exchange available.`;

  return {
    title,
    description,
    keywords: [
      product.title,
      `${product.title} price`,
      `${product.title} ${geo.city.toLowerCase()}`,
      `${brand} battery ${geo.city.toLowerCase()}`,
      `${brand} battery price`,
      product.category,
      `${product.category} battery price ${geo.cityAlt.toLowerCase()}`,
      `buy ${product.category?.toLowerCase()} battery online`,
      "battery", geo.city, "doorstep delivery", "free installation",
      capacity ? `${capacity} battery` : "",
    ].filter(Boolean),
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      title: product.title,
      description: `${capacity ? `${capacity} · ` : ""}${product.warrantyMonths} months warranty · ₹${price.toLocaleString("en-IN")}`,
      type: "website",
      url: `${siteUrl}/products/${slug}`,
      siteName,
      images: product.images[0] ? [{
        url: product.images[0].url,
        alt: product.title,
      }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} — ₹${price.toLocaleString("en-IN")}`,
      description: `${capacity ? `${capacity}, ` : ""}${product.warrantyMonths}m warranty. Free delivery in ${geo.city}.`,
      images: product.images[0] ? [product.images[0].url] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) notFound();

  const price = product.variants[0]?.price ?? 0;
  const capacity = product.specs.find(s => s.key === "Capacity")?.value ?? "";
  const voltage = product.specs.find(s => s.key === "Voltage")?.value ?? "";

  // Rich Product JSON-LD with Offer, AggregateRating, warranty, seller, and area served.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description ?? `${product.title} — ${capacity} ${product.category} battery with ${product.warrantyMonths} months warranty.`,
    category: product.category,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    sku: product.variants[0]?.sku,
    mpn: product.variants[0]?.sku,
    image: product.images.map(i => i.url),
    url: `${siteUrl}/products/${slug}`,
    ...(capacity && { weight: { "@type": "QuantitativeValue", value: capacity } }),
    ...(voltage && { additionalProperty: [{ "@type": "PropertyValue", name: "Voltage", value: voltage }] }),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: String(price),
      priceValidUntil: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      availability: product.variants.some(v => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}/products/${slug}`,
      seller: {
        "@type": "Organization",
        name: siteName,
        url: siteUrl,
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "0",
          currency: "INR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: geo.country,
          addressRegion: geo.state,
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: geo.country,
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
      },
    },
    aggregateRating: product.ratingCount > 0 ? {
      "@type": "AggregateRating",
      ratingValue: product.ratingAverage,
      reviewCount: product.ratingCount,
      bestRating: 5,
      worstRating: 1,
    } : undefined,
    ...(parseInt(product.warrantyMonths, 10) > 0 && {
      warranty: {
        "@type": "WarrantyPromise",
        durationOfWarranty: {
          "@type": "QuantitativeValue",
          value: product.warrantyMonths,
          unitCode: "MON",
        },
        warrantyScope: "https://schema.org/FullRefundWarranty",
      },
    }),
  };

  // BreadcrumbList for rich results.
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Products", item: `${siteUrl}/products` },
      ...(product.category ? [{ "@type": "ListItem", position: 3, name: product.category, item: `${siteUrl}/collections/${product.category.toLowerCase().replace(/\s+/g, "-")}-batteries` }] : []),
      { "@type": "ListItem", position: product.category ? 4 : 3, name: product.title },
    ],
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <ProductDetail product={product} />
    </StoreShell>
  );
}
