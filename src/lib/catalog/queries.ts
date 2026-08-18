import { createClient, createStaticClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { products as staticProducts, type Product } from "@/data/catalog";
import {
  finderCategories as staticFinderCategories,
  fitBatteries as staticFitBatteries,
  groupSpec as staticGroupSpec,
  type FinderCategory,
  type FitBattery,
} from "@/data/fitment";
import {
  toProduct, toFitBattery, toMakesByCategory, toGroupSpec,
  type ProductRow, type VehicleRow,
} from "./mappers";

/**
 * Catalogue reads.
 *
 * Until Supabase is provisioned these fall back to the bundled sample data so
 * the storefront keeps rendering. That fallback covers the *unconfigured* case
 * only — a query that fails against a configured project is allowed to throw,
 * because quietly serving stale prices is worse than an error page.
 */

const PRODUCT_SELECT = `
  slug, title, price, compare_at_price, warranty_months, tone, badge, short_description, core_charge,
  product_variants ( stock_quantity, low_stock_threshold ),
  brands ( name ),
  categories ( name ),
  product_specifications ( spec_key, spec_value, spec_unit )
`;

const VEHICLE_SELECT = `vehicle_type, make, model, variant, year_from, year_to, fitment_group`;

function fail(context: string, error: { message: string }): never {
  throw new Error(`Catalogue query failed (${context}): ${error.message}`);
}

/** Home page "Batteries people rely on". */
export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  if (!isSupabaseConfigured) return staticProducts.slice(0, limit);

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

/** Filters applied in memory against the sample data. */
/** "₹15,800" -> 15800 */
const priceValue = (formatted: string) => Number(formatted.replace(/[^0-9]/g, "")) || 0;

function filterStatic(filters: CatalogFilters): Product[] {
  const term = filters.query?.trim().toLowerCase();

  const rows = staticProducts.filter(p => {
    if (term && !`${p.name} ${p.category} ${p.spec}`.toLowerCase().includes(term)) return false;
    if (filters.capacity && !p.spec.startsWith(filters.capacity)) return false;
    if (filters.inStockOnly && p.stock <= 0) return false;
    const value = priceValue(p.price);
    if (filters.minPrice !== undefined && value < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && value > filters.maxPrice) return false;
    return true;
  });

  // The sample path has to sort itself; against Supabase this is done in SQL.
  switch (filters.sort) {
    case "price-asc":  return rows.sort((a, b) => priceValue(a.price) - priceValue(b.price));
    case "price-desc": return rows.sort((a, b) => priceValue(b.price) - priceValue(a.price));
    case "name":       return rows.sort((a, b) => a.name.localeCompare(b.name));
    case "newest":     return rows.slice().reverse();
    default:           return rows.sort((a, b) => Number(!!b.tag) - Number(!!a.tag));
  }
}

/** Catalogue grid with faceted filtering, search and sorting (section 8.1). */
export async function getCatalogProducts(filters: CatalogFilters = {}): Promise<Product[]> {
  const { categorySlug, brandSlug, query: term, capacity, minPrice, maxPrice, inStockOnly, sort = "featured", limit = 48 } = filters;

  if (!isSupabaseConfigured) return filterStatic(filters);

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

  for (const { column, ascending } of SORT_COLUMNS[sort] ?? SORT_COLUMNS.featured) {
    query = query.order(column, { ascending });
  }

  const { data, error } = await query;
  if (error) fail("catalogue products", error);

  let rows = (data as unknown as ProductRow[]).map(toProduct);

  // Capacity lives in product_specifications and stock across variants, so both
  // are narrowed after mapping rather than in SQL.
  if (capacity) rows = rows.filter(p => p.spec.startsWith(capacity));
  if (inStockOnly) rows = rows.filter(p => p.stock > 0);

  return rows;
}

/** Distinct capacities present in the catalogue, for the filter sidebar. */
export async function getCapacityFacets(categorySlug?: string): Promise<string[]> {
  const products = await getCatalogProducts({ categorySlug, limit: 200 });
  const values = new Set(products.map(p => p.spec.replace(/[^0-9]/g, "")).filter(Boolean));
  return [...values].sort((a, b) => Number(a) - Number(b));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured) {
    return staticProducts.find(p => slug.includes(p.name.toLowerCase().split(" ")[0])) ?? null;
  }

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
 * Slugs to prerender. Runs at build time from generateStaticParams.
 *
 * Unlike the other reads this never throws: choosing what to prerender is not
 * worth failing a deploy over. If the database is unreachable we simply
 * prerender nothing and the pages render on demand instead.
 */
export async function getProductSlugs(): Promise<string[]> {
  // Falling back keeps the same set of pages prerendering before the DB exists.
  if (!isSupabaseConfigured) return staticProducts.map(p => slugify(p.name));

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
  if (!isSupabaseConfigured) {
    return {
      categories: staticFinderCategories,
      batteries: staticFitBatteries,
      groupSpec: staticGroupSpec,
    };
  }

  const supabase = await createClient();
  const [vehicles, batteries] = await Promise.all([
    supabase.from("vehicles").select(VEHICLE_SELECT).order("make").order("model"),
    supabase.from("products").select(PRODUCT_SELECT).eq("status", "active"),
  ]);

  if (vehicles.error) fail("finder vehicles", vehicles.error);
  if (batteries.error) fail("finder batteries", batteries.error);

  const makesByCategory = toMakesByCategory(vehicles.data as unknown as VehicleRow[]);
  const rows = batteries.data as unknown as ProductRow[];

  // Copy the static copy deck (headings, hints, symbols) and swap in live makes.
  const categories: Record<string, FinderCategory> = {};
  for (const [name, config] of Object.entries(staticFinderCategories)) {
    categories[name] = { ...config, makes: makesByCategory[name] ?? [] };
  }

  return {
    categories,
    batteries: rows.map(toFitBattery).filter(b => b.group),
    groupSpec: toGroupSpec(rows),
  };
}
