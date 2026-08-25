import type { Metadata } from "next";
import { siteUrl, siteName } from "@/lib/site";
import { ToastProvider } from "@/components/chrome/toast";
import { Analytics } from "@/components/chrome/analytics";
import { PageLoader } from "@/components/chrome/page-loader";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BatteryBooking | Car & Inverter Batteries Delivered in Bengaluru",
    template: `%s | ${siteName}`,
  },
  description: "Buy genuine car, inverter, and two-wheeler batteries online in Bengaluru. Free same-day doorstep delivery, certified installation, and best prices on Amaron and Exide batteries.",
  keywords: ["buy car battery bangalore", "inverter battery delivery bengaluru", "amaron battery shop bangalore", "battery replacement near me bengaluru", "two wheeler battery delivery", "exide battery dealers bangalore"],
  openGraph: { 
    siteName, 
    locale: "en_IN", 
    type: "website",
    title: "BatteryBooking | Battery Delivery & Installation in Bengaluru",
    description: "Get genuine car and inverter batteries delivered and installed at your doorstep anywhere in Bengaluru."
  },
};

const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": "AutoPartsStore",
  name: siteName,
  url: siteUrl,
  description: "Bengaluru's trusted doorstep battery replacement service. We deliver and install genuine car, inverter, and two-wheeler batteries.",
  areaServed: {
    "@type": "City",
    name: "Bengaluru",
    sameAs: "https://en.wikipedia.org/wiki/Bangalore"
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Bengaluru",
    addressRegion: "Karnataka",
    addressCountry: "IN"
  },
  priceRange: "₹₹",
  serviceArea: {
    "@type": "GeoCircle",
    geoMidpoint: {
      "@type": "GeoCoordinates",
      latitude: "12.9716",
      longitude: "77.5946"
    },
    geoRadius: "40000"
  },
  offers: {
    "@type": "Offer",
    itemOffered: {
      "@type": "Service",
      name: "Battery Delivery and Installation"
    }
  }
};

const webSiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: siteUrl,
  potentialAction: {
    "@type": "SearchAction",
    target: `${siteUrl}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }} />
        <PageLoader/>
        <ToastProvider>{children}</ToastProvider>
        <Analytics/>
      </body>
    </html>
  );
}
