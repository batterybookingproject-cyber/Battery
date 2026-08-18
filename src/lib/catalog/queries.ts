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
  slug, title, price, compare_at_price, warranty_months, tone, badge, short_description,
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

/** Catalogue grid. `categorySlug` narrows to one collection. */
export async function getCatalogProducts(
  { categorySlug, limit = 48 }: { categorySlug?: string; limit?: number } = {},
): Promise<Product[]> {
  if (!isSupabaseConfigured) return staticProducts;

  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active")
    .limit(limit);

  if (categorySlug) {
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", categorySlug)
      .maybeSingle();
    if (categoryError) fail("category lookup", categoryError);
    // An unknown slug shows the whole range rather than an empty grid.
    if (category) query = query.eq("category_id", category.id);
  }

  const { data, error } = await query.order("is_featured", { ascending: false }).order("title");
  if (error) fail("catalogue products", error);
  return (data as unknown as ProductRow[]).map(toProduct);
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
