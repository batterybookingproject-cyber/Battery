import type { Metadata } from "next";
import { siteUrl, siteName, geo, seoBrands } from "@/lib/site";
import { StoreShell } from "@/components/store-shell";
import { HomePage } from "@/components/pages";

export const metadata: Metadata = {
  title: `${siteName} | Buy Car & Inverter Batteries Online in ${geo.city}`,
  description: `${geo.city}'s #1 battery store. Buy genuine ${seoBrands.slice(0, 3).join(", ")} car, inverter & two-wheeler batteries online. Free 2-hour doorstep delivery, expert installation, old battery exchange & best prices across ${geo.city}. Same-day service in Whitefield, Koramangala, HSR Layout, Electronic City & all areas.`,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${siteName} — ${geo.city}'s #1 Doorstep Battery Service`,
    description: `Buy car & inverter batteries online. Free delivery & installation across ${geo.city}.`,
    url: siteUrl,
    type: "website",
  },
};

export default function Page() {
  return <StoreShell><HomePage /></StoreShell>;
}
