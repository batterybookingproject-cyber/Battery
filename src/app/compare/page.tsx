import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ComparePage } from "@/components/compare-page";
import { geo } from "@/lib/site";

export const metadata: Metadata = {
  title: `Compare Batteries Side by Side — Capacity, Warranty & Price | ${geo.city}`,
  description: `Compare car, inverter & two-wheeler batteries side by side. Check capacity, warranty, price, compatibility & specifications before buying. Make an informed choice with free delivery in ${geo.city}.`,
  alternates: { canonical: "/compare" },
  keywords: [
    `compare car batteries`,
    `battery comparison ${geo.city.toLowerCase()}`,
    `amaron vs exide`,
    `best car battery comparison`,
    `inverter battery comparison`,
  ],
};

export default function Page() {
  return <StoreShell><ComparePage /></StoreShell>;
}
