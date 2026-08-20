import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: slug.replace(/-/g, " ").replace(/^./, c => c.toUpperCase()),
    description: "Practical battery guidance from the BatteryBooking power desk.",
    alternates: { canonical: `/blog/${slug}` },
  };
}

export default function Page() {
  return <StoreShell><ContentPage page="blog" /></StoreShell>;
}
