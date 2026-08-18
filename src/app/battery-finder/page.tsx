import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { FinderPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Battery finder",
  description: "Find the exact battery for your vehicle by brand and model, with confirmed fitment.",
  alternates: { canonical: "/battery-finder" },
};

export default function Page() {
  return <StoreShell><FinderPage /></StoreShell>;
}
