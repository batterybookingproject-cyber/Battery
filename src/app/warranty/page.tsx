import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";
import { siteName, geo } from "@/lib/site";

export const metadata: Metadata = {
  title: `Warranty Policy — Battery Warranty Registration & Claims | ${siteName}`,
  description: `All batteries sold by ${siteName} come with manufacturer-backed warranty (12–72 months). Learn about warranty coverage, claim process, and registration. Free pickup & replacement across ${geo.city}.`,
  alternates: { canonical: "/warranty" },
  keywords: [
    `battery warranty ${geo.city.toLowerCase()}`,
    `battery warranty claim`,
    `car battery warranty period`,
    `inverter battery warranty`,
    `battery replacement warranty ${geo.cityAlt.toLowerCase()}`,
  ],
};

export default function Page() {
  return <StoreShell><ContentPage page="warranty" /></StoreShell>;
}
