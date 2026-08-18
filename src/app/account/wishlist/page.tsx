import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Batteries you have saved for later.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="wishlist" /></StoreShell>;
}
