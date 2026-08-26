import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";
import { siteName, geo, siteUrl, serviceAreas, seoBrands } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${siteName} — ${geo.city}'s Trusted Battery Delivery & Installation Service`,
  description: `${siteName} is ${geo.city}'s leading doorstep battery replacement service. We deliver and install genuine ${seoBrands.slice(0, 3).join(", ")} batteries across ${serviceAreas.slice(0, 5).join(", ")} & all areas. Same-day delivery, expert installation, manufacturer warranty & old battery exchange.`,
  alternates: { canonical: "/about" },
  keywords: [
    `battery shop ${geo.city.toLowerCase()}`,
    `battery delivery service ${geo.cityAlt.toLowerCase()}`,
    `battery installation service ${geo.city.toLowerCase()}`,
    `doorstep battery replacement ${geo.city.toLowerCase()}`,
    `${siteName.toLowerCase()}`,
  ],
  openGraph: {
    title: `About ${siteName} — ${geo.city}'s Battery Experts`,
    description: `Trusted by thousands in ${geo.city}. Free delivery & installation of genuine batteries.`,
    url: `${siteUrl}/about`,
  },
};

export default function Page() {
  return <StoreShell><ContentPage page="about" /></StoreShell>;
}
