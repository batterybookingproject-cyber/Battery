import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Battery notes",
  description: "Practical guides to buying, maintaining and getting more from your battery.",
  alternates: { canonical: "/blog" },
};

export default function Page() {
  return <StoreShell><ContentPage page="blog" /></StoreShell>;
}
