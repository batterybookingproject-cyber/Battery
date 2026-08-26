import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * Enhanced robots.txt with explicit allows for important pages
 * and blocks for non-indexable content.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/*",
          "/account",
          "/account/*",
          "/cart",
          "/checkout",
          "/checkout/*",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/api/*",
          "/auth/*",
          "/search?*",  // Prevent indexing search result pages with parameters
        ],
      },
      {
        userAgent: "Googlebot",
        allow: [
          "/",
          "/products/*",
          "/collections/*",
          "/brands/*",
          "/battery-finder",
          "/deals",
          "/faq",
          "/about",
          "/contact",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
