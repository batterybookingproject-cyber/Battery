import type { Product } from "@/data/catalog";
import type { FitMake, FitBattery } from "@/data/fitment";
import { inr } from "@/lib/format";
import { formatVehicleYears } from "@/lib/fitment/years";

/**
 * Pure row -> view-model translation.
 *
 * Kept free of any Supabase import so it can be exercised directly against
 * rows pulled straight out of Postgres.
 */

export type SpecRow = { spec_key: string; spec_value: string; spec_unit: string | null; display_order?: number | null };

export type ProductRow = {
  slug: string;
  core_charge?: number | null;
  product_variants?: { id: string; stock_quantity: number; low_stock_threshold: number; is_default: boolean }[];
  title: string;
  price: number;
  compare_at_price: number | null;
  warranty_months: string;
  tone: string;
  badge: string | null;
  short_description: string | null;
  brands: { name: string } | null;
  categories: { name: string } | null;
  product_specifications: SpecRow[];
  product_images?: ImageRow[];
};

export type ImageRow = {
  url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

/**
 * The photo a card should show: the one marked primary, else the lowest sort
 * order. Uploading does not guarantee a primary exists on older rows, so this
 * never assumes one.
 */
export function primaryImage(images: ImageRow[] | undefined): ImageRow | null {
  if (!images || images.length === 0) return null;
  return images.find(i => i.is_primary)
    ?? [...images].sort((a, b) => a.sort_order - b.sort_order)[0];
}

export type VehicleRow = {
  vehicle_type: string;
  make: string;
  model: string;
  variant: string | null;
  year_from: number | null;
  year_to: number | null;
  fitment_group: string;
};

/** "Car Batteries" -> "Car battery", matching how cards label a product. */
export function categoryLabel(name: string | null | undefined): string {
  if (!name) return "Battery";
  return name.replace(/\bBatteries\b/, "battery").replace(/\bBattery\b/, "battery");
}

/**
 * Spec keys that carry a battery's fitment group, in priority order.
 *
 * "Fitment group" is the explicit one, but in battery retail the case type is
 * the same value — a DIN65 battery has case DIN65 and fits the DIN65 group —
 * and "Case" is the field people naturally fill in. Reading both means a
 * correctly described product cannot silently fail to match a vehicle.
 */
export const FITMENT_SPEC_KEYS = ["Fitment Group", "Fitment group", "Case"] as const;

/**
 * The fitment group a product belongs to, upper-cased to match vehicles, which
 * are normalised on save and on CSV import.
 */
export function fitmentGroupOf(specs: SpecRow[]): string {
  for (const key of FITMENT_SPEC_KEYS) {
    const hit = specs.find(s => s.spec_key === key);
    if (hit?.spec_value?.trim()) return hit.spec_value.trim().toUpperCase();
  }
  return "";
}

export function specValue(specs: SpecRow[], key: string): string | null {
  const hit = specs.find(s => s.spec_key === key);
  if (!hit) return null;
  return hit.spec_unit ? `${hit.spec_value} ${hit.spec_unit}` : hit.spec_value;
}

export function discountLabel(price: number, mrp: number | null): string {
  if (!mrp || mrp <= price) return "";
  return `${Math.round((1 - price / mrp) * 100)}% off`;
}

/** Stock wording shown on cards and the product page. */
export function stockLabel(stock: number, threshold = 5): string {
  if (stock <= 0) return "Sold out";
  return stock <= threshold ? "Low stock" : "In stock";
}

export function toProduct(row: ProductRow): Product {
  const warranty = row.warranty_months ? row.warranty_months : "None";
  const coreCharge = Number(row.core_charge ?? 0);
  const stock = (row.product_variants ?? []).reduce((n, v) => n + v.stock_quantity, 0);
  const threshold = row.product_variants?.[0]?.low_stock_threshold ?? 5;
  const photo = primaryImage(row.product_images);
  return {
    slug: row.slug,
    coreCharge,
    // Indian battery retail quotes both: headline assumes the old battery
    // comes back, the higher figure is when it does not.
    priceWithoutExchange: inr(row.price + coreCharge),
    stock,
    stockLabel: stockLabel(stock, threshold),
    name: row.title,
    category: categoryLabel(row.categories?.name),
    price: inr(row.price),
    oldPrice: inr(row.compare_at_price ?? row.price),
    discount: discountLabel(row.price, row.compare_at_price),
    spec: specValue(row.product_specifications, "Capacity") ?? "",
    feature: `${row.warranty_months} warranty`,
    warranty,
    tone: row.tone,
    image: photo?.url ?? null,
    imageAlt: photo?.alt_text || row.title,
    brand: row.brands?.name ?? "",
    warrantyMonths: parseInt(row.warranty_months, 10) || 0,
    voltage: specValue(row.product_specifications, "Voltage") ?? "",
    ...(row.badge ? { tag: row.badge } : {}),
  };
}

export type CompareProduct = Product & {
  brand: string;
  /** Raw figures, so the table can mark the best price, capacity and warranty. */
  priceValue: number;
  capacityAh: number;
  warrantyMonths: number;
  /** Every structured specification, in the order the admin arranged them. */
  specs: { key: string; value: string }[];
};

/**
 * A catalogue product with the extra fields the comparison table lines up.
 *
 * The specification list is carried through whole rather than being narrowed
 * to a fixed set of keys, so a battery described with an unusual attribute
 * still gets its own row instead of quietly disappearing from the comparison.
 */
export function toCompareProduct(row: ProductRow): CompareProduct {
  const capacity = specValue(row.product_specifications, "Capacity") ?? "";
  return {
    ...toProduct(row),
    brand: row.brands?.name ?? "",
    priceValue: row.price,
    capacityAh: Number.parseFloat(capacity.replace(/[^0-9.]/g, "")) || 0,
    warrantyMonths: parseInt(row.warranty_months, 10) || 0,
    specs: [...row.product_specifications]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map(s => ({
        key: s.spec_key,
        value: s.spec_unit ? `${s.spec_value} ${s.spec_unit}` : s.spec_value,
      })),
  };
}

export function toFitBattery(row: ProductRow): FitBattery {
  const photo = primaryImage(row.product_images);
  const variant = row.product_variants?.slice().sort((a, b) => Number(b.is_default) - Number(a.is_default))[0];
  return {
    name: row.title,
    slug: row.slug,
    brand: row.brands?.name ?? "",
    group: fitmentGroupOf(row.product_specifications),
    capacity: specValue(row.product_specifications, "Capacity") ?? "",
    image: photo?.url ?? null,
    imageAlt: photo?.alt_text || row.title,
    price: row.price,
    mrp: row.compare_at_price ?? row.price,
    warranty: row.warranty_months || "None",
    tone: row.tone,
    variantId: variant?.id ?? "",
    ...(row.badge ? { tag: row.badge } : {}),
  };
}


/** Which finder category a vehicle row belongs to. */
export const VEHICLE_TYPE_TO_CATEGORY: Record<string, string> = {
  car: "Car",
  two_wheeler: "Two-wheeler",
  inverter: "Inverter",
  solar: "Solar",
};

/**
 * Collapse flat vehicle rows into the make -> models shape the finder renders.
 * Insertion order is preserved so brands and models appear as seeded.
 */
export function toFitMakes(rows: VehicleRow[]): FitMake[] {
  const makes = new Map<string, FitMake>();
  for (const row of rows) {
    let make = makes.get(row.make);
    if (!make) {
      make = { name: row.make, models: [] };
      makes.set(row.make, make);
    }
    const years = formatVehicleYears(row.year_from, row.year_to);
    const modelKey = `${row.model}|${row.variant ?? ""}|${years}`;
    // Merge entries that share the same model + variant + year range.
    const existing = make.models.find(
      m => `${m.name}|${m.fuel}|${m.years}` === modelKey,
    );
    if (existing) {
      if (!existing.group.includes(row.fitment_group)) {
        existing.group.push(row.fitment_group);
      }
    } else {
      make.models.push({
        name: row.model,
        fuel: row.variant ?? "",
        years,
        group: [row.fitment_group],
      });
    }
  }
  return [...makes.values()];
}

/** Group vehicle rows by finder category, then by make. */
export function toMakesByCategory(rows: VehicleRow[]): Record<string, FitMake[]> {
  const byCategory: Record<string, VehicleRow[]> = {};
  for (const row of rows) {
    const category = VEHICLE_TYPE_TO_CATEGORY[row.vehicle_type];
    if (!category) continue;
    (byCategory[category] ||= []).push(row);
  }
  return Object.fromEntries(
    Object.entries(byCategory).map(([category, list]) => [category, toFitMakes(list)]),
  );
}

/**
 * The fitment-group description shown on result cards, rebuilt from the
 * products that carry each group.
 */
export function toGroupSpec(rows: ProductRow[]): Record<string, string> {
  const spec: Record<string, string> = {};
  for (const row of rows) {
    const group = fitmentGroupOf(row.product_specifications);
    if (group && row.short_description && !spec[group]) spec[group] = row.short_description;
  }
  return spec;
}
