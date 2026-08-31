import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { FinderPage } from "@/components/pages";
import { siteUrl, siteName, geo } from "@/lib/site";

export const metadata: Metadata = {
  title: `Battery Finder — Find the Right Battery for Your Car, Bike or Inverter in ${geo.city}`,
  description: `Use our battery finder to get the exact battery for your car, two-wheeler or inverter. Select your vehicle brand & model for confirmed fitment. Free doorstep delivery & installation in ${geo.city}. Works for Maruti, Hyundai, Tata, Honda, Toyota & 50+ brands.`,
  alternates: { canonical: "/battery-finder" },
  keywords: [
    `battery finder ${geo.city.toLowerCase()}`,
    `find car battery by vehicle ${geo.cityAlt.toLowerCase()}`,
    `which battery fits my car`,
    `car battery compatibility check`,
    `maruti battery ${geo.city.toLowerCase()}`,
    `hyundai battery ${geo.city.toLowerCase()}`,
    `honda battery ${geo.cityAlt.toLowerCase()}`,
    `inverter battery size calculator`,
  ],
  openGraph: {
    title: `Battery Finder — Which Battery Fits Your Vehicle?`,
    description: `Select your car or bike model and find the perfect battery with confirmed fitment, price & warranty.`,
    url: `${siteUrl}/battery-finder`,
  },
};

// FAQPage schema to capture "which battery fits my car" rich snippets.
const finderFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How do I find the right battery for my car?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Use our Battery Finder tool — select your car brand, model, and variant, and we'll show you every compatible battery with confirmed fitment, price, and warranty. We deliver and install for free anywhere in ${geo.city}.`,
      },
    },
    {
      "@type": "Question",
      name: "Which battery fits my Hyundai Creta?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `The Hyundai Creta typically uses a DIN55/DIN65 battery. Use our Battery Finder to get the exact match for your variant and year. We carry Amaron, Exide, and other top brands with 36–72 month warranty options.`,
      },
    },
    {
      "@type": "Question",
      name: `Do you deliver batteries in ${geo.city}?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `Yes! We offer free doorstep delivery and installation across all areas of ${geo.city} including Whitefield, Koramangala, HSR Layout, Electronic City, Indiranagar, and more. Most orders are delivered within 2 hours.`,
      },
    },
  ],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(finderFaqJsonLd) }} />
      <FinderPage selectedCategorySlug={category} />
    </StoreShell>
  );
}
