import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { inr } from "@/lib/format";
import { FITMENT_SPEC_KEYS } from "@/lib/catalog/mappers";
import type { Enums } from "@/types/database";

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
    const years = v.year_from && v.year_to ? `${v.year_from}–${v.year_to}` : "";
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
    product_specifications: { spec_key: string; spec_value: string; spec_unit: string | null }[];
  };

  return ((data ?? []) as unknown as Row[])
    .map(p => {
      const capacitySpec = p.product_specifications.find(s => s.spec_key === "Capacity");
      const capacity = capacitySpec
        ? `${capacitySpec.spec_value}${capacitySpec.spec_unit ? ` ${capacitySpec.spec_unit}` : ""}`
        : "";

      return {
        slug: p.slug,
        title: p.title,
        brand: p.brands?.name ?? null,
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
