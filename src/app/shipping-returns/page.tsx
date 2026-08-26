import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";
import { siteName, geo, serviceAreas } from "@/lib/site";

export const metadata: Metadata = {
  title: `Free Delivery & Returns — Battery Shipping Policy | ${siteName} ${geo.city}`,
  description: `Free 2-hour doorstep battery delivery & installation across ${geo.city} (${serviceAreas.slice(0, 6).join(", ")} & all areas). Easy returns within 7 days. Safe battery shipping with DG-compliant packaging. No hidden charges.`,
  alternates: { canonical: "/shipping-returns" },
  keywords: [
    `battery delivery ${geo.city.toLowerCase()}`,
    `free battery delivery ${geo.cityAlt.toLowerCase()}`,
    `battery return policy`,
    `same day battery delivery ${geo.city.toLowerCase()}`,
    `battery shipping charges`,
    `doorstep battery delivery near me`,
  ],
};

export default function Page() {
  return <StoreShell><ContentPage page="shipping-returns" /></StoreShell>;
}
