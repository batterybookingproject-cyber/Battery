import type { Metadata } from "next";
import { FinderPage } from "@/components/pages";
import { StoreShell } from "@/components/store-shell";

export const metadata: Metadata = {
  title: "Battery Finder",
  robots: { index: false, follow: true },
};

/**
 * A category-specific finder entry point. The URL is shareable and preserves
 * the category selection before the customer starts choosing a brand.
 */
export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;

  return <StoreShell><FinderPage selectedCategorySlug={category}/></StoreShell>;
}
