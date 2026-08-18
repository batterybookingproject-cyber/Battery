import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "My orders",
  description: "Your Voltloop order history.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="orders" /></StoreShell>;
}
