import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { products } from "@/data/catalog";
import { collectionCategories } from "@/data/fitment";
import { slugify } from "@/lib/format";

const staticPaths = [
  "", "products", "brands", "deals", "new-arrivals", "battery-finder", "compare",
  "track-order", "about", "contact", "shipping-returns", "warranty",
  "terms-conditions", "privacy-policy", "faq", "blog",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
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
    ...products.map(product => ({
      url: `${siteUrl}/products/${slugify(product.name)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
