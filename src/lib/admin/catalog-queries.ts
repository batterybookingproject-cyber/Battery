import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Enums } from "@/types/database";

/**
 * Reads for the catalogue administration screens (documentation section 7,
 * modules 4-8, 15-16, 27).
 *
 * Ordinary cookie client throughout, so RLS enforces the role matrix: a
 * catalogue editor can read and write products, but tax and shipping are
 * manager-and-above and settings are super-admin only.
 */

export type EditableProduct = {
  id: string; title: string; slug: string; sku: string;
  description: string | null; short_description: string | null;
  brand_id: string | null; category_id: string | null; tax_class_id: string | null;
  /** Slug of the selected category, used to detect no-fitment types (inverter, solar, generator). */
  category_slug: string | null;
  price: number; compare_at_price: number | null; cost: number | null;
  core_charge: number; warranty_months: string;
  weight_kg: number | null; length_mm: number | null; width_mm: number | null; height_mm: number | null;
  is_hazmat: boolean; is_featured: boolean; tone: Enums<"product_tone">; badge: string | null;
  status: Enums<"product_status">;
  meta_title: string | null; meta_description: string | null;
  product_variants: {
    id: string; variant_name: string; sku: string; price: number;
    stock_quantity: number; low_stock_threshold: number; is_default: boolean;
  }[];
  product_specifications: {
    id: string; spec_key: string; spec_value: string; spec_unit: string | null;
    display_order: number; is_filterable: boolean;
  }[];
  product_images: { id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }[];
};

export async function getProductForEdit(id: string): Promise<EditableProduct | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(`
      id, title, slug, sku, description, short_description,
      brand_id, category_id, tax_class_id,
      price, compare_at_price, cost, core_charge, warranty_months,
      weight_kg, length_mm, width_mm, height_mm,
      is_hazmat, is_featured, tone, badge, status, meta_title, meta_description,
      product_variants ( id, variant_name, sku, price, stock_quantity, low_stock_threshold, is_default ),
      product_specifications ( id, spec_key, spec_value, spec_unit, display_order, is_filterable ),
      product_images ( id, url, alt_text, sort_order, is_primary )
    `)
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  // category_slug is not stored on the product row — it is resolved in
  // AdminProductEdit by matching category_id against the options list.
  return { ...data as unknown as EditableProduct, category_slug: null };
}



/** Options for the product editor's select fields. */
export async function getProductFormOptions() {
  if (!isSupabaseConfigured) return { categories: [], brands: [], taxClasses: [] };
  const supabase = await createClient();
  const [categories, brands, taxClasses] = await Promise.all([
    supabase.from("categories").select("id, name, slug, parent_id").order("sort_order").order("name"),
    supabase.from("brands").select("id, name, slug").order("name"),
    supabase.from("tax_classes").select("id, name, rate_percent").order("name"),
  ]);
  return {
    categories: categories.data ?? [],
    brands: brands.data ?? [],
    taxClasses: taxClasses.data ?? [],
  };
}

export async function getAdminCategories() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, parent_id, description, sort_order, is_active, image_url")
    .order("sort_order").order("name");
  return data ?? [];
}

export async function getAdminBrands() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("brands")
    .select("id, name, slug, description, logo_url, is_featured, sort_order")
    .order("sort_order").order("name");
  return data ?? [];
}

export async function getTaxClasses() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("tax_classes")
    .select("id, name, hsn_code, rate_percent, is_inclusive")
    .order("name");
  return data ?? [];
}

export type AdminZone = {
  id: string; name: string; country: string; states: string[]; pincodes: string[];
  is_active: boolean; sort_order: number;
  shipping_rates: {
    id: string; name: string; kind: Enums<"shipping_rate_kind">; amount: number;
    free_above_value: number | null; hazmat_surcharge: number;
    delivery_estimate: string | null; is_active: boolean;
  }[];
};

export async function getShippingZones(): Promise<AdminZone[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("shipping_zones")
    .select(`id, name, country, states, pincodes, is_active, sort_order,
             shipping_rates ( id, name, kind, amount, free_above_value, hazmat_surcharge, delivery_estimate, is_active )`)
    .order("sort_order");
  return (data ?? []) as unknown as AdminZone[];
}

export async function getStoreSettings(): Promise<Record<string, Record<string, unknown>>> {
  if (!isSupabaseConfigured) return {};
  const supabase = await createClient();
  const { data } = await supabase.from("store_settings").select("key, value");
  return Object.fromEntries((data ?? []).map(r => [r.key, (r.value ?? {}) as Record<string, unknown>]));
}

export async function getCmsPages() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("cms_pages")
    .select("id, slug, title, content, meta_title, meta_description, is_published, updated_at")
    .order("slug");
  return data ?? [];
}

export async function getBanners() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("banners")
    .select("id, placement, heading, subheading, cta_text, cta_link, image_url, sort_order, is_active")
    .order("placement").order("sort_order");
  return data ?? [];
}

export async function getFaqs() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("faqs").select("id, category, question, answer, sort_order, is_active")
    .order("category").order("sort_order");
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Serviceable pincodes
// ---------------------------------------------------------------------------

export type ServiceablePincode = {
  id: string;
  pincode: string;
  area_name: string | null;
  city: string;
  state: string;
  is_active: boolean;
  delivery_estimate: string | null;
  created_at: string;
};

export async function getServiceablePincodes(
  { query, limit = 200 }: { query?: string; limit?: number } = {},
): Promise<ServiceablePincode[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  let q = supabase
    .from("serviceable_pincodes")
    .select("id, pincode, area_name, city, state, is_active, delivery_estimate, created_at")
    .order("city")
    .order("pincode")
    .limit(limit);

  if (query) {
    const safe = query.replace(/[%,()]/g, " ").trim();
    if (safe) q = q.or(`pincode.ilike.%${safe}%,area_name.ilike.%${safe}%,city.ilike.%${safe}%`);
  }

  const { data } = await q;
  return (data ?? []) as ServiceablePincode[];
}

