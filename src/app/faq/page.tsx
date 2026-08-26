import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";
import { siteName, geo, siteUrl, seoBrands } from "@/lib/site";

export const metadata: Metadata = {
  title: `FAQ — Battery Buying Guide, Delivery & Warranty Help | ${siteName}`,
  description: `Get answers about car battery replacement, inverter battery sizing, delivery timelines in ${geo.city}, warranty claims, old battery exchange, installation process and payment options at ${siteName}.`,
  alternates: { canonical: "/faq" },
  keywords: [
    `battery faq ${geo.city.toLowerCase()}`,
    `how to choose car battery`,
    `inverter battery size guide`,
    `battery warranty claim ${geo.cityAlt.toLowerCase()}`,
    `battery exchange process`,
    `car battery installation time`,
    `battery delivery time ${geo.city.toLowerCase()}`,
  ],
};

/**
 * FAQPage structured data — the highest-impact schema for content pages.
 * Each question-answer pair can appear as a rich result under the page link.
 */
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: `How fast is battery delivery in ${geo.city}?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `We deliver and install batteries within 2 hours anywhere in ${geo.city}, including Whitefield, Koramangala, HSR Layout, Electronic City, Indiranagar, JP Nagar, and all other areas. Delivery is free on all orders.`,
      },
    },
    {
      "@type": "Question",
      name: "How do I choose the right car battery?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Use our Battery Finder tool — select your car brand, model, and year, and we'll show you every compatible battery with confirmed fitment. Or simply give us your registration number and we'll recommend the right battery. We carry ${seoBrands.join(", ")} and more.`,
      },
    },
    {
      "@type": "Question",
      name: "Do you offer old battery exchange?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Yes! We accept old batteries of any brand during delivery and give you an exchange discount. The old battery is picked up when we install the new one — no extra trips needed. Exchange values range from ₹200 to ₹1,500 depending on the battery type and condition.`,
      },
    },
    {
      "@type": "Question",
      name: "What warranty do your batteries come with?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "All batteries come with manufacturer-backed warranty ranging from 12 to 72 months depending on the product. Warranty is registered automatically at the time of purchase. Claims are handled directly through us — just call or WhatsApp and we'll arrange a replacement or refund.",
      },
    },
    {
      "@type": "Question",
      name: "What payment methods do you accept?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "We accept all major payment methods: Credit/Debit cards, UPI (GPay, PhonePe, Paytm), Net Banking, and Cash on Delivery. Online payments are secured through Razorpay with bank-grade encryption.",
      },
    },
    {
      "@type": "Question",
      name: `Which areas in ${geo.city} do you serve?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `We deliver to all areas within a 40km radius of ${geo.city} city centre, including Whitefield, Koramangala, Indiranagar, HSR Layout, Electronic City, Jayanagar, JP Nagar, Marathahalli, Banashankari, Rajajinagar, BTM Layout, Hebbal, Yelahanka, Sarjapur Road, Bellandur, Malleshwaram, and many more.`,
      },
    },
    {
      "@type": "Question",
      name: "Is installation included with battery delivery?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, free professional installation is included with every battery purchase. Our trained technicians carry all necessary tools and will install the battery at your doorstep, test the charging system, and safely dispose of or exchange your old battery.",
      },
    },
    {
      "@type": "Question",
      name: "How do I know if my car battery needs replacement?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Common signs include: slow engine cranking, dim headlights, dashboard battery warning light, the battery is more than 3 years old, frequent jump-starts needed, or swelling/corrosion on the battery case. If you notice any of these, it's time for a new battery. We offer free battery health checks during delivery.",
      },
    },
  ],
};

export default function Page() {
  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <ContentPage page="faq" />
    </StoreShell>
  );
}
