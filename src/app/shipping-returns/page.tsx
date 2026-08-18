import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Delivery and returns",
  description: "Delivery timelines, charges, battery shipping rules and returns.",
  alternates: { canonical: "/shipping-returns" },
};

export default function Page() {
  return <StoreShell><ContentPage page="shipping-returns" /></StoreShell>;
}
