import type { Metadata } from "next";
import { siteUrl, siteName, siteTagline, geo, seoBrands, serviceAreas } from "@/lib/site";
import { ToastProvider } from "@/components/chrome/toast";
import { Analytics } from "@/components/chrome/analytics";
import { PageLoader } from "@/components/chrome/page-loader";
import "./globals.css";

/** Search engine verification codes — set in .env.local after verifying in each console. */
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "";
const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || "";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} | Buy Car & Inverter Batteries Online in ${geo.city}`,
    template: `%s | ${siteName}`,
  },
  description: `${geo.city}'s top-rated battery store. Buy genuine Amaron, Exide & Luminous car, inverter, two-wheeler and solar batteries online. Free 2-hour doorstep delivery, certified installation, old battery exchange & best prices in ${geo.city}.`,
  keywords: [
    `buy car battery ${geo.cityAlt.toLowerCase()}`,
    `car battery price ${geo.city.toLowerCase()}`,
    `inverter battery delivery ${geo.city.toLowerCase()}`,
    `amaron battery shop ${geo.cityAlt.toLowerCase()}`,
    `exide battery dealers ${geo.cityAlt.toLowerCase()}`,
    `battery replacement near me ${geo.city.toLowerCase()}`,
    `two wheeler battery ${geo.cityAlt.toLowerCase()}`,
    `best car battery ${geo.city.toLowerCase()}`,
    `battery home delivery ${geo.city.toLowerCase()}`,
    `car battery installation ${geo.cityAlt.toLowerCase()}`,
    `inverter battery price ${geo.city.toLowerCase()}`,
    `battery exchange ${geo.city.toLowerCase()}`,
    `doorstep battery replacement ${geo.cityAlt.toLowerCase()}`,
    ...seoBrands.map(b => `${b.toLowerCase()} battery ${geo.city.toLowerCase()}`),
  ],
  openGraph: {
    siteName,
    locale: "en_IN",
    type: "website",
    title: `${siteName} | ${siteTagline}`,
    description: `Get genuine car and inverter batteries delivered and installed at your doorstep anywhere in ${geo.city}. Free delivery, expert installation & old battery exchange.`,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — ${siteTagline}`,
    description: `Buy car & inverter batteries online in ${geo.city}. Free 2-hour delivery & installation.`,
  },
  alternates: {
    canonical: "/",
  },
  verification: {
    ...(googleVerification && { google: googleVerification }),
    ...(bingVerification && { other: { "msvalidate.01": bingVerification } }),
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  other: {
    "geo.region": `${geo.country}-${geo.state.substring(0, 2).toUpperCase()}`,
    "geo.placename": geo.city,
    "geo.position": `${geo.lat};${geo.lng}`,
    "ICBM": `${geo.lat}, ${geo.lng}`,
  },
  icons: {
    icon: "/images/logo.jpg",
    apple: "/images/logo.jpg",
  },
};

/**
 * LocalBusiness + AutoPartsStore structured data.
 * Tells Google this is a real business in Bengaluru that serves specific areas.
 */
const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": ["AutoPartsStore", "Store"],
  "@id": `${siteUrl}/#business`,
  name: siteName,
  alternateName: "Battery Booking",
  url: siteUrl,
  description: `${geo.city}'s trusted doorstep battery replacement service. We deliver and install genuine car, inverter, and two-wheeler batteries across ${geo.city}.`,
  slogan: siteTagline,
  areaServed: [
    {
      "@type": "City",
      name: geo.city,
      sameAs: "https://en.wikipedia.org/wiki/Bangalore",
    },
    ...serviceAreas.slice(0, 10).map(area => ({
      "@type": "Place",
      name: `${area}, ${geo.city}`,
    })),
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: geo.city,
    addressRegion: geo.state,
    addressCountry: geo.country,
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: geo.lat,
    longitude: geo.lng,
  },
  priceRange: "₹₹",
  currenciesAccepted: "INR",
  paymentAccepted: "Cash, Credit Card, Debit Card, UPI, Net Banking",
  serviceArea: {
    "@type": "GeoCircle",
    geoMidpoint: {
      "@type": "GeoCoordinates",
      latitude: geo.lat,
      longitude: geo.lng,
    },
    geoRadius: geo.radiusMetres,
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Battery Catalogue",
    itemListElement: [
      {
        "@type": "OfferCatalog",
        name: "Car Batteries",
        itemListElement: seoBrands.map(brand => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Product",
            name: `${brand} Car Battery`,
          },
        })),
      },
      {
        "@type": "OfferCatalog",
        name: "Inverter Batteries",
      },
      {
        "@type": "OfferCatalog",
        name: "Two-Wheeler Batteries",
      },
    ],
  },
  brand: seoBrands.map(name => ({ "@type": "Brand", name })),
  knowsAbout: [
    "Car Battery Replacement",
    "Inverter Battery Installation",
    "Battery Exchange Program",
    "Doorstep Battery Delivery",
    `Battery Service in ${geo.city}`,
  ],
};

/** WebSite schema with SearchAction for site-links search box. */
const webSiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: siteName,
  url: siteUrl,
  description: `Buy batteries online in ${geo.city} — car, inverter, two-wheeler and solar.`,
  publisher: { "@id": `${siteUrl}/#business` },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${siteUrl}/search?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

/** Organization schema — connects the brand to the website and business. */
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization`,
  name: siteName,
  url: siteUrl,
  sameAs: [
    // Add real social links when available
    // "https://www.instagram.com/batterybooking",
    // "https://www.facebook.com/batterybooking",
  ],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    areaServed: geo.country,
    availableLanguage: ["English", "Hindi", "Kannada"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        {/* Geo-targeting hints for search engines */}
        <meta name="geo.region" content={`${geo.country}-KA`} />
        <meta name="geo.placename" content={geo.city} />
        <meta name="geo.position" content={`${geo.lat};${geo.lng}`} />
        <meta name="ICBM" content={`${geo.lat}, ${geo.lng}`} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <PageLoader/>
        <ToastProvider>{children}</ToastProvider>
        <Analytics/>
      </body>
    </html>
  );
}
