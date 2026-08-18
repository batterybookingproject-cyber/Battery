import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "My account",
  description: "Your Voltloop orders, addresses and warranties.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="overview" /></StoreShell>;
}
