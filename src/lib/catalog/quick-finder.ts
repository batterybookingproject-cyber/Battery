import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { inr } from "@/lib/format";
import { FITMENT_SPEC_KEYS } from "@/lib/catalog/mappers";
import { collectionCategories } from "@/data/fitment";
import type { Enums } from "@/types/database";
import { formatVehicleYears } from "@/lib/fitment/years";

/**
 * Backs the home page quick finder: type a car name, get its models, pick one,
 * see the batteries that fit (documentation section 10).
 *
 * Vehicles and products meet through the fitment group, the same join the full
 * finder and the seed use.
 */

export type VehicleMatch = {
  id: string;
  make: string;
  model: string;
  variant: string | null;
  years: string;
  group: string;
  label: string;
};

export type FittingBattery = {
  slug: string;
  title: string;
  brand: string | null;
  image: string | null;
  imageAlt: string;
  capacity: string;
  warrantyMonths: number;
  price: string;
  priceWithoutExchange: string;
  comparePrice: string | null;
  discount: string;
  stock: number;
  tone: string;
};

type VehicleType = Enums<"vehicle_type">;

const CATEGORY_TO_TYPE: Record<string, VehicleType> = {
  Car: "car",
  "Two-wheeler": "two_wheeler",
  Inverter: "inverter",
  Solar: "solar",
};

/**
 * Slug → vehicle_type enum. Used to resolve DB category slugs to the vehicle
 * type needed for the vehicles table query, even for categories not in the
 * hardcoded CATEGORY_TO_TYPE map.
 */
const SLUG_TO_VEHICLE_TYPE: Record<string, VehicleType> = {
  "car-batteries": "car",
  "two-wheeler-batteries": "two_wheeler",
  "inverter-batteries": "inverter",
  "solar-batteries": "solar",
};

/** Shape returned by the categories endpoint for the QuickFinder UI. */
export type FinderCategoryTab = {
  /** Finder-friendly name, e.g. "Car", "Two-wheeler". */
  name: string;
  /** DB slug, e.g. "car-batteries". */
  slug: string;
  /** Search placeholder, e.g. "Search your car — Creta, Swift, Nexon…" */
  placeholder: string;
  /**
   * True for categories that don't use vehicle fitment (inverter, solar,
   * generator). The QuickFinder will redirect to the collection page instead
   * of showing a vehicle search.
   */
  noFitment?: boolean;
};

/** Placeholder text per finder-friendly category name. */
const PLACEHOLDER_MAP: Record<string, string> = {
  Car: "Search your car — Creta, Swift, Nexon…",
  Inverter: "Search your inverter — Luminous, 900 VA…",
  "Two-wheeler": "Search your bike — Activa, Splendor…",
  Solar: "Search your solar system — 2 kW…",
  Generator: "Browse generator batteries by capacity…",
};

function buildPlaceholder(name: string): string {
  return PLACEHOLDER_MAP[name] ?? `Search your ${name.toLowerCase()}…`;
}

/**
 * Fetch active category tabs from the database, mapped to finder-friendly
 * names. Falls back to a hardcoded set when Supabase is not configured.
 */
export async function getFinderCategories(): Promise<FinderCategoryTab[]> {
  // Slugs that don't use vehicle fitment — customers browse by capacity / brand.
  const NO_FITMENT_SLUGS = new Set(["inverter-batteries", "solar-batteries", "generator-batteries"]);

  const fallback: FinderCategoryTab[] = [
    { name: "Car", slug: "car-batteries", placeholder: PLACEHOLDER_MAP.Car },
    { name: "Inverter", slug: "inverter-batteries", placeholder: PLACEHOLDER_MAP.Inverter, noFitment: true },
    { name: "Two-wheeler", slug: "two-wheeler-batteries", placeholder: PLACEHOLDER_MAP["Two-wheeler"] },
    { name: "Solar", slug: "solar-batteries", placeholder: PLACEHOLDER_MAP.Solar, noFitment: true },
  ];

  if (!isSupabaseConfigured) return fallback;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("is_active", true)
    .order("sort_order");

  if (error || !data || data.length === 0) return fallback;

  return data.map(cat => {
    // Map "car-batteries" → "Car" using the existing collectionCategories lookup
    const finderName = collectionCategories[cat.slug] || cat.name.replace(/ Batteries?$/i, "");
    return {
      name: finderName,
      slug: cat.slug,
      placeholder: buildPlaceholder(finderName),
      noFitment: NO_FITMENT_SLUGS.has(cat.slug),
    };
  });
}


/** Vehicles matching a partial make or model within one category. */
export async function findVehicles(category: string, term: string, limit = 8): Promise<VehicleMatch[]> {
  const query = term.trim();
  if (!isSupabaseConfigured || query.length < 2) return [];

  const vehicleType = CATEGORY_TO_TYPE[category];
  if (!vehicleType) return [];

  // Strip PostgREST filter metacharacters before interpolating into `or`.
  const safe = query.replace(/[%,()]/g, " ").trim();
  if (!safe) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("vehicles")
    .select("id, make, model, variant, year_from, year_to, fitment_group")
    .eq("vehicle_type", vehicleType)
    .or(`make.ilike.%${safe}%,model.ilike.%${safe}%,variant.ilike.%${safe}%`)
    .order("make").order("model")
    .limit(limit);

  return (data ?? []).map(v => {
    const years = formatVehicleYears(v.year_from, v.year_to);
    return {
      id: v.id,
      make: v.make,
      model: v.model,
      variant: v.variant,
      years,
      group: v.fitment_group,
      label: [v.make, v.model, v.variant].filter(Boolean).join(" "),
    };
  });
}

/** Batteries carrying a given fitment group, cheapest first. */
export async function findBatteriesForGroup(group: string, limit = 6): Promise<FittingBattery[]> {
  if (!isSupabaseConfigured || !group) return [];

  const supabase = await createClient();

  // Step 1: find product IDs whose specs match the fitment group.
  // Uses ilike for case-insensitive matching so "DIN50" matches "din50" etc.
  const { data: specRows } = await supabase
    .from("product_specifications")
    .select("product_id")
    .in("spec_key", [...FITMENT_SPEC_KEYS])
    .ilike("spec_value", group);

  const productIds = [...new Set((specRows ?? []).map(r => r.product_id))];
  if (productIds.length === 0) return [];

  // Step 2: fetch full product details for those IDs.
  // Querying from `products` avoids the self-referencing nested select
  // (product_specifications → products → product_specifications) that
  // causes PostgREST to silently return empty results.
  const { data } = await supabase
    .from("products")
    .select(`
      slug, title, price, compare_at_price, core_charge, warranty_months, tone,
      brands ( name ),
      product_variants ( stock_quantity ),
      product_images ( url, alt_text, is_primary, sort_order ),
      product_specifications ( spec_key, spec_value, spec_unit )
    `)
    .in("id", productIds)
    .eq("status", "active")
    .limit(limit);

  type Row = {
    slug: string; title: string; price: number; compare_at_price: number | null;
    core_charge: number; warranty_months: string; tone: string;
    brands: { name: string } | null;
    product_variants: { stock_quantity: number }[];
    product_images: { url: string; alt_text: string; is_primary: boolean; sort_order: number }[];
    product_specifications: { spec_key: string; spec_value: string; spec_unit: string | null }[];
  };

  return ((data ?? []) as unknown as Row[])
    .map(p => {
      const image = p.product_images
        ?.slice()
        .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0];
      const capacitySpec = p.product_specifications.find(s => s.spec_key === "Capacity");
      const capacity = capacitySpec
        ? `${capacitySpec.spec_value}${capacitySpec.spec_unit ? ` ${capacitySpec.spec_unit}` : ""}`
        : "";

      return {
        slug: p.slug,
        title: p.title,
        brand: p.brands?.name ?? null,
        image: image?.url ?? null,
        imageAlt: image?.alt_text || p.title,
        capacity,
        warrantyMonths: parseInt(p.warranty_months, 10) || 0,
        price: inr(p.price),
        priceWithoutExchange: inr(p.price + Number(p.core_charge ?? 0)),
        comparePrice: p.compare_at_price ? inr(p.compare_at_price) : null,
        discount: p.compare_at_price && p.compare_at_price > p.price
          ? `${Math.round((1 - p.price / p.compare_at_price) * 100)}% off`
          : "",
        stock: p.product_variants.reduce((n, v) => n + v.stock_quantity, 0),
        tone: p.tone,
      };
    })
    .sort((a, b) => Number(a.price.replace(/[^0-9]/g, "")) - Number(b.price.replace(/[^0-9]/g, "")));
}

export type CategoryBrand = { name: string; slug: string; count: number };

/**
 * Returns distinct brands (name, slug, product count) for a given category
 * slug. Used by the QuickFinder to show a brand picker for no-fitment
 * categories (inverter, solar, generator) instead of a static "Browse" link.
 */
export async function getBrandsForCategory(categorySlug: string): Promise<CategoryBrand[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();

  // Look up category id from slug.
  const { data: catRow } = await supabase
    .from("categories").select("id").eq("slug", categorySlug).maybeSingle();
  if (!catRow) return [];

  // Fetch active products in that category, joined to brands.
  const { data } = await supabase
    .from("products")
    .select("brands ( name )")
    .eq("status", "active")
    .eq("category_id", catRow.id);

  if (!data) return [];

  // Collapse to unique brand names with counts.
  const counts = new Map<string, number>();
  for (const row of data as { brands: { name: string } | null }[]) {
    const name = row.brands?.name;
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([name, count]) => ({
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      count,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
