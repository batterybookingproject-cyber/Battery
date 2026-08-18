import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "My reviews",
  description: "Reviews you have submitted and their status.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="reviews" /></StoreShell>;
}
