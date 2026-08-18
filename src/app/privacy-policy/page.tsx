import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Voltloop collects, uses and protects your data.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <StoreShell><ContentPage page="privacy-policy" /></StoreShell>;
}
