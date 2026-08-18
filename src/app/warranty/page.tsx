import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Warranty policy",
  description: "Warranty coverage by product type and how to make a claim.",
  alternates: { canonical: "/warranty" },
};

export default function Page() {
  return <StoreShell><ContentPage page="warranty" /></StoreShell>;
}
