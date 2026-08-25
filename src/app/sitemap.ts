import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getProductSlugs, getBrandFacets } from "@/lib/catalog/queries";
import { collectionCategories } from "@/data/fitment";

const staticPaths = [
  "", "products", "brands", "deals", "new-arrivals", "battery-finder", "compare",
  "track-order", "about", "contact", "shipping-returns", "warranty",
  "terms-conditions", "privacy-policy", "faq", "blog",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [productSlugs, brands] = await Promise.all([
    getProductSlugs(),
    getBrandFacets(),
  ]);

  return [
    ...staticPaths.map(path => ({
      url: `${siteUrl}/${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...Object.keys(collectionCategories).map(slug => ({
      url: `${siteUrl}/collections/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...brands.map(brand => ({
      url: `${siteUrl}/brands/${brand.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...productSlugs.map(slug => ({
      url: `${siteUrl}/products/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
