// Single source of truth for absolute URLs used by metadata, sitemap and robots.
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const siteName = "BatteryBooking";

/** SEO & schema constants — keep in sync with the real business. */
export const siteTagline = "Bengaluru's #1 Doorstep Battery Service";
export const businessPhone = "+91-80-XXXX-XXXX";       // Update with real number
export const businessEmail = "support@batterybooking.in";
export const businessWhatsApp = "+919876543210";         // Update with real number

export const geo = {
  city: "Bengaluru",
  cityAlt: "Bangalore",
  state: "Karnataka",
  country: "IN",
  lat: "12.9716",
  lng: "77.5946",
  radiusMetres: "40000",
} as const;

/** Prominent areas we serve — used in meta descriptions and area-page generation. */
export const serviceAreas = [
  "Whitefield", "Koramangala", "Indiranagar", "HSR Layout", "Electronic City",
  "Jayanagar", "JP Nagar", "Marathahalli", "Banashankari", "Rajajinagar",
  "BTM Layout", "Hebbal", "Yelahanka", "Sarjapur Road", "Bellandur",
  "Malleshwaram", "RT Nagar", "Basavanagudi", "Majestic", "KR Puram",
] as const;

/** Primary product categories for SEO coverage. */
export const seoCategories = [
  { name: "Car Batteries", slug: "car-batteries" },
  { name: "Inverter Batteries", slug: "inverter-batteries" },
  { name: "Two-Wheeler Batteries", slug: "two-wheeler-batteries" },
  { name: "Solar Batteries", slug: "solar-batteries" },
] as const;

/** Brands carried — used for meta keywords and brand schema. */
export const seoBrands = ["Amaron", "Exide", "Luminous", "Livguard", "Tata Green", "SF Sonic"] as const;
