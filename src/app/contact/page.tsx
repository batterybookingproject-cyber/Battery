import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";
import { siteName, geo, siteUrl, serviceAreas } from "@/lib/site";

export const metadata: Metadata = {
  title: `Contact ${siteName} — Battery Help, Orders & Support in ${geo.city}`,
  description: `Reach the ${siteName} power desk for battery advice, order tracking, warranty claims, or installation help. We serve all of ${geo.city} including ${serviceAreas.slice(0, 8).join(", ")} & more. Call, WhatsApp, or email us.`,
  alternates: { canonical: "/contact" },
  keywords: [
    `battery shop contact ${geo.city.toLowerCase()}`,
    `battery delivery helpline ${geo.cityAlt.toLowerCase()}`,
    `battery complaint ${geo.city.toLowerCase()}`,
    `battery service near me`,
  ],
  openGraph: {
    title: `Contact ${siteName} — Get Battery Help`,
    description: `Call, WhatsApp or email for battery advice, orders & warranty support in ${geo.city}.`,
    url: `${siteUrl}/contact`,
  },
};

export default function Page() {
  return <StoreShell><ContentPage page="contact" /></StoreShell>;
}
