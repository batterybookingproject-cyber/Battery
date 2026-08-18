import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getMyReviews } from "@/lib/account/queries";
import { ReviewList } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "My reviews",
  description: "Reviews you have submitted and their status.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const reviews = await getMyReviews();
  return <StoreShell><AccountShell page="reviews"><ReviewList reviews={reviews}/></AccountShell></StoreShell>;
}
