import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ComparePage } from "@/components/compare-page";

export const metadata: Metadata = {
  title: "Compare batteries",
  description: "Compare batteries side by side across capacity, warranty and fit.",
  alternates: { canonical: "/compare" },
};

export default function Page() {
  return <StoreShell><ComparePage /></StoreShell>;
}
