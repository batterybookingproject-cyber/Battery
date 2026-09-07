import { createClient, createStaticClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Product } from "@/data/catalog";
import { finderCategories, type FinderCategory, type FitBattery } from "@/data/fitment";
import {
  toProduct, toFitBattery, toMakesByCategory, toGroupSpec, toCompareProduct,
  type ProductRow, type VehicleRow, type CompareProduct,
} from "./mappers";

/**
 * Catalogue reads.
 *
 * There is no sample-data fallback: with Supabase unconfigured these return
 * nothing and the storefront shows its empty states. A query that fails
 * against a configured project throws rather than degrading, because quietly
 * serving wrong prices is worse than an error page.
 */

const PRODUCT_SELECT = `
  slug, title, price, compare_at_price, warranty_months, tone, badge, short_description, core_charge,
  product_variants ( id, stock_quantity, low_stock_threshold, is_default ),
  brands ( name ),
  categories ( name ),
  product_specifications ( spec_key, spec_value, spec_unit, display_order ),
  product_images ( url, alt_text, is_primary, sort_order )
`;

const VEHICLE_SELECT = `vehicle_type, make, model, variant, year_from, year_to, fitment_group`;

function fail(context: string, error: { message: string }): never {
  throw new Error(`Catalogue query failed (${context}): ${error.message}`);
}

/** Home page "Batteries people rely on". */
export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active")
    .order("is_featured", { ascending: false })
    .order("title")
    .limit(limit);

  if (error) fail("featured products", error);
  return (data as unknown as ProductRow[]).map(toProduct);
}

export type CatalogFilters = {
  categorySlug?: string;
  brandSlug?: string;
  /** Full-text / SKU / part-number search (section 8.1). */
  query?: string;
  /** Capacity in Ah, matched against the structured specification. */
  capacity?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  /** Warranty matched against the warranty_months column. */
  warrantyMonths?: string;
  /** Voltage value, matched against the Voltage specification. */
  voltage?: string;
  sort?: CatalogSort;
  limit?: number;
};

export type CatalogSort = "featured" | "price-asc" | "price-desc" | "newest" | "name";

export const SORT_LABELS: Record<CatalogSort, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  newest: "Newest first",
  name: "Name A–Z",
};

/** Column and direction for each sort option. */
const SORT_COLUMNS: Record<CatalogSort, { column: string; ascending: boolean }[]> = {
  featured: [{ column: "is_featured", ascending: false }, { column: "title", ascending: true }],
  "price-asc": [{ column: "price", ascending: true }],
  "price-desc": [{ column: "price", ascending: false }],
  newest: [{ column: "created_at", ascending: false }],
  name: [{ column: "title", ascending: true }],
};

/** Catalogue grid with faceted filtering, search and sorting (section 8.1). */
export async function getCatalogProducts(filters: CatalogFilters = {}): Promise<Product[]> {
  const { categorySlug, brandSlug, query: term, capacity, minPrice, maxPrice, inStockOnly, warrantyMonths, voltage, sort = "featured", limit = 48 } = filters;

  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active")
    .limit(limit);

  if (categorySlug) {
    const { data: category, error: categoryError } = await supabase
      .from("categories").select("id").eq("slug", categorySlug).maybeSingle();
    if (categoryError) fail("category lookup", categoryError);
    // An unknown slug shows the whole range rather than an empty grid.
    if (category) query = query.eq("category_id", category.id);
  }

  if (brandSlug) {
    const { data: brand } = await supabase
      .from("brands").select("id").eq("slug", brandSlug).maybeSingle();
    if (brand) query = query.eq("brand_id", brand.id);
  }

  if (term) {
    // Name, SKU and part number in one pass (section 8.1).
    const safe = term.replace(/[%,()]/g, " ").trim();
    if (safe) query = query.or(`title.ilike.%${safe}%,sku.ilike.%${safe}%,short_description.ilike.%${safe}%`);
  }

  if (minPrice !== undefined) query = query.gte("price", minPrice);
  if (maxPrice !== undefined) query = query.lte("price", maxPrice);
  if (warrantyMonths !== undefined) query = query.ilike("warranty_months", `${warrantyMonths}%`);

  for (const { column, ascending } of SORT_COLUMNS[sort] ?? SORT_COLUMNS.featured) {
    query = query.order(column, { ascending });
  }

  const { data, error } = await query;
  if (error) fail("catalogue products", error);

  let rows = (data as unknown as ProductRow[]).map(toProduct);

  // Capacity and voltage live in product_specifications and stock across
  // variants, so these are narrowed after mapping rather than in SQL.
  if (capacity) rows = rows.filter(p => p.spec.startsWith(capacity));
  if (voltage) rows = rows.filter(p => p.voltage.startsWith(voltage));
  if (inStockOnly) rows = rows.filter(p => p.stock > 0);

  return rows;
}

/** Distinct capacities present in the catalogue, for the filter sidebar. */
export async function getCapacityFacets(categorySlug?: string): Promise<string[]> {
  const products = await getCatalogProducts({ categorySlug, limit: 200 });
  const values = new Set(products.map(p => p.spec.replace(/[^0-9]/g, "")).filter(Boolean));
  return [...values].sort((a, b) => Number(a) - Number(b));
}

/** Distinct brand names present in the catalogue, for the filter sidebar. */
export async function getBrandFacets(categorySlug?: string): Promise<{ name: string; slug: string }[]> {
  const products = await getCatalogProducts({ categorySlug, limit: 200 });
  const seen = new Map<string, string>();
  for (const p of products) {
    if (p.brand && !seen.has(p.brand)) {
      seen.set(p.brand, p.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    }
  }
  return [...seen.entries()].map(([name, slug]) => ({ name, slug })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Static version of getBrandFacets for sitemap generation */
export async function getStaticBrandFacets(): Promise<{ name: string; slug: string }[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("products")
      .select("brands(name)")
      .eq("status", "active");
      
    if (error || !data) return [];
    
    const seen = new Map<string, string>();
    for (const row of data as any[]) {
      const brandName = row.brands?.name;
      if (brandName && !seen.has(brandName)) {
        seen.set(brandName, brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
      }
    }
    return [...seen.entries()].map(([name, slug]) => ({ name, slug })).sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.warn(`[catalogue] could not list static brands: ${error instanceof Error ? error.message : error}`);
    return [];
  }
}

/** Distinct warranty durations present in the catalogue, for the filter sidebar. */
export async function getWarrantyFacets(categorySlug?: string): Promise<number[]> {
  const products = await getCatalogProducts({ categorySlug, limit: 200 });
  const values = new Set(products.map(p => p.warrantyMonths).filter(Boolean));
  return [...values].sort((a, b) => a - b);
}

/** Distinct voltages present in the catalogue, for the filter sidebar. */
export async function getVoltageFacets(categorySlug?: string): Promise<string[]> {
  const products = await getCatalogProducts({ categorySlug, limit: 200 });
  const values = new Set(products.map(p => p.voltage.replace(/[^0-9]/g, "")).filter(Boolean));
  return [...values].sort((a, b) => Number(a) - Number(b));
}

/** Fetch category image_url and name by slug, for the catalog hero background. */
export async function getCategoryBySlug(slug: string): Promise<{ name: string; image_url: string | null } | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("name, image_url")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

/** Fetch all active categories with their images, for the vehicle finder. */
export async function getCategoryImages(): Promise<{ slug: string; name: string; image_url: string | null }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("slug, name, image_url")
    .eq("is_active", true)
    .order("sort_order");
  return data ?? [];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) fail("product detail", error);
  return data ? toProduct(data as unknown as ProductRow) : null;
}

/**
 * The batteries on the comparison list, in the order they were added.
 *
 * A slug that no longer resolves — unpublished, renamed or deleted since it
 * went on the list — is dropped rather than shown as a blank column.
 */
export async function getCompareProducts(slugs: string[]): Promise<CompareProduct[]> {
  if (!isSupabaseConfigured || slugs.length === 0) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("slug", slugs)
    .eq("status", "active");

  if (error) fail("comparison products", error);

  const bySlug = new Map(
    (data as unknown as ProductRow[]).map(row => [row.slug, toCompareProduct(row)]),
  );
  return slugs.map(slug => bySlug.get(slug)).filter((p): p is CompareProduct => Boolean(p));
}

/**
 * Slugs to prerender. Runs at build time from generateStaticParams.
 *
 * Unlike the other reads this never throws: choosing what to prerender is not
 * worth failing a deploy over. If the database is unreachable we simply
 * prerender nothing and the pages render on demand instead.
 */
export async function getProductSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];

  try {
    // Cookie-free: this runs at build time, outside any request scope.
    const supabase = createStaticClient();
    const { data, error } = await supabase.from("products").select("slug").eq("status", "active");
    if (error || !data) {
      console.warn(`[catalogue] could not list product slugs: ${error?.message ?? "no data"}`);
      return [];
    }
    return data.map(row => row.slug);
  } catch (error) {
    console.warn(`[catalogue] could not list product slugs: ${error instanceof Error ? error.message : error}`);
    return [];
  }
}

export type FinderData = {
  categories: Record<string, FinderCategory>;
  batteries: FitBattery[];
  groupSpec: Record<string, string>;
};

/**
 * Everything the vehicle finder renders: brands and models per category, the
 * batteries they map to, and each fitment group's description.
 */
export async function getFinderData(): Promise<FinderData> {
  // No database yet: the finder renders its category step and then has
  // nothing to offer, which is the honest state.
  if (!isSupabaseConfigured) {
    return { categories: finderCategories, batteries: [], groupSpec: {} };
  }

  const supabase = await createClient();
  const [vehicles, batteries, dbCategories] = await Promise.all([
    supabase.from("vehicles").select(VEHICLE_SELECT).order("make").order("model"),
    supabase.from("products").select(PRODUCT_SELECT).eq("status", "active"),
    supabase.from("categories").select("name, slug").eq("is_active", true).order("sort_order"),
  ]);

  if (vehicles.error) fail("finder vehicles", vehicles.error);
  if (batteries.error) fail("finder batteries", batteries.error);

  const makesByCategory = toMakesByCategory(vehicles.data as unknown as VehicleRow[]);
  const rows = batteries.data as unknown as ProductRow[];

  // Build a category-name → products map for no-fitment categories.
  // We use the categories join already present in PRODUCT_SELECT.
  const productsByCategory: Record<string, typeof rows> = {};
  for (const row of rows) {
    const catName = row.categories?.name ?? "";
    if (!productsByCategory[catName]) productsByCategory[catName] = [];
    productsByCategory[catName].push(row);
  }

  // Map DB categories to finder steps. Only include categories currently active in the database.
  const categories: Record<string, FinderCategory> = {};
  
  // collectionCategories maps DB slugs to the internal fitment names (e.g. "car-batteries" -> "Car")
  const { collectionCategories } = await import("@/data/fitment");

  for (const dbCat of (dbCategories.data ?? [])) {
    const fitmentName = collectionCategories[dbCat.slug] || dbCat.name;
    const makes = makesByCategory[fitmentName] ?? [];
    const config = finderCategories[fitmentName] || {
      symbol: "⚡",
      makeStep: "Brand",
      modelStep: "Model",
      makeHeading: `Pick your ${dbCat.name.toLowerCase()} brand`,
      makeHint: `Choose the brand of your ${dbCat.name.toLowerCase()}.`,
      modelHint: `Pick the exact model.`,
      searchNoun: "brands",
      makes: [],
      // Auto-detect: if this category has no vehicle data in the DB, treat it
      // as no-fitment so the finder skips the brand/model steps.
      noFitment: makes.length === 0,
      collectionSlug: dbCat.slug,
    };

    // For no-fitment categories, pre-load the products so the finder can show
    // a brand picker → inline product list without an extra fetch.
    const noFitmentBatteries = (config.noFitment || makes.length === 0)
      ? (productsByCategory[dbCat.name] ?? []).map(toFitBattery)
      : undefined;

    categories[dbCat.name] = { ...config, makes, noFitmentBatteries };
  }

  return {
    categories,
    batteries: rows.map(toFitBattery).filter(b => b.group),
    groupSpec: toGroupSpec(rows),
  };
}

