import type { Metadata } from "next";
import { siteUrl, siteName } from "@/lib/site";
import { ToastProvider } from "@/components/chrome/toast";
import { Analytics } from "@/components/chrome/analytics";
import { PageLoader } from "@/components/chrome/page-loader";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BatteryBooking | Batteries, delivered in Bengaluru",
    template: `%s | ${siteName}`,
  },
  description: "Genuine car, inverter, two-wheeler and solar batteries with clear prices, doorstep delivery and certified installation.",
  openGraph: { siteName, locale: "en_IN", type: "website" },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: siteUrl,
  areaServed: "Bengaluru, India",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <PageLoader/>
        <ToastProvider>{children}</ToastProvider>
        <Analytics/>
      </body>
    </html>
  );
}
