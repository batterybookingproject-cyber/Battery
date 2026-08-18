import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getMyWishlist } from "@/lib/account/queries";
import { Wishlist } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Batteries you have saved for later.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const entries = await getMyWishlist();
  return <StoreShell><AccountShell page="wishlist"><Wishlist entries={entries}/></AccountShell></StoreShell>;
}
