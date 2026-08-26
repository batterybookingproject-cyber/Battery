import type { MetadataRoute } from "next";
import { siteUrl, serviceAreas, seoCategories, seoBrands } from "@/lib/site";
import { getProductSlugs, getStaticBrandFacets } from "@/lib/catalog/queries";
import { collectionCategories } from "@/data/fitment";

/**
 * Enhanced sitemap with proper priorities, category coverage, and
 * area-specific signals for Bengaluru local SEO.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [productSlugs, brands] = await Promise.all([
    getProductSlugs(),
    getStaticBrandFacets(),
  ]);

  // High-priority static pages — money pages and key content.
  const highPriorityPaths = [
    { path: "", priority: 1.0, freq: "daily" as const },
    { path: "products", priority: 0.9, freq: "daily" as const },
    { path: "battery-finder", priority: 0.9, freq: "weekly" as const },
    { path: "deals", priority: 0.9, freq: "daily" as const },
    { path: "new-arrivals", priority: 0.8, freq: "daily" as const },
    { path: "brands", priority: 0.8, freq: "weekly" as const },
    { path: "compare", priority: 0.7, freq: "weekly" as const },
  ];

  // Medium-priority content/trust pages.
  const contentPaths = [
    "about", "contact", "faq", "warranty", "shipping-returns",
    "track-order", "blog",
  ];

  // Low-priority legal/auth pages.
  const legalPaths = [
    "terms-conditions", "privacy-policy",
  ];

  return [
    // High-priority pages
    ...highPriorityPaths.map(({ path, priority, freq }) => ({
      url: `${siteUrl}/${path}`,
      lastModified: now,
      changeFrequency: freq,
      priority,
    })),

    // Collection category pages (very high priority for SEO).
    ...Object.keys(collectionCategories).map(slug => ({
      url: `${siteUrl}/collections/${slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.95,
    })),

    // Brand pages (high priority).
    ...brands.map(brand => ({
      url: `${siteUrl}/brands/${brand.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),

    // Individual product pages.
    ...productSlugs.map(slug => ({
      url: `${siteUrl}/products/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),

    // Content pages.
    ...contentPaths.map(path => ({
      url: `${siteUrl}/${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),

    // Legal pages (lowest priority).
    ...legalPaths.map(path => ({
      url: `${siteUrl}/${path}`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
