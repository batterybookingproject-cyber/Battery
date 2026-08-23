/**
 * The shape a product takes once it reaches the UI.
 *
 * There is no sample data here: everything comes from Supabase. See
 * supabase/seed-data/catalogue.json for the data used to build seed.sql.
 */
export type Product = {
  slug: string;
  name: string;
  category: string;
  /** Headline price, which assumes the old battery is handed back. */
  price: string;
  oldPrice: string;
  discount: string;
  /** Price when no old battery is returned: headline + core charge. */
  priceWithoutExchange: string;
  coreCharge: number;
  spec: string;
  feature: string;
  warranty: string;
  /** Raw warranty months for filtering. */
  warrantyMonths: number;
  tone: string;
  tag?: string;
  stock: number;
  /** "In stock" | "Low stock" | "Sold out" */
  stockLabel: string;
  /** Primary uploaded photo. Null falls back to the illustrated battery. */
  image: string | null;
  imageAlt: string;
  /** Brand name, e.g. "Amaron", "Exide". */
  brand: string;
  /** Voltage from specs, e.g. "12 V". */
  voltage: string;
};
