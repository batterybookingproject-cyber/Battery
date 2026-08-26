import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { inr } from "@/lib/format";

export type Suggestion = { slug: string; title: string; price: string; category: string };

/**
 * Instant search suggestions for the header overlay (documentation section
 * 8.1): product name, SKU and part number in one pass.
 */
export async function suggest(term: string, limit = 6): Promise<Suggestion[]> {
  const query = term.trim();
  if (query.length < 2) return [];

  if (!isSupabaseConfigured) return [];

  // Strip PostgREST filter metacharacters before interpolating into `or`.
  const safe = query.replace(/[%,().!]/g, " ").trim();
  if (!safe) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("slug, title, price, categories ( name )")
    .eq("status", "active")
    .or(`title.ilike.%${safe}%,sku.ilike.%${safe}%,short_description.ilike.%${safe}%`)
    .limit(limit);

  type Row = { slug: string; title: string; price: number; categories: { name: string } | null };
  return ((data ?? []) as unknown as Row[]).map(r => ({
    slug: r.slug,
    title: r.title,
    price: inr(r.price),
    category: r.categories?.name ?? "Battery",
  }));
}

/** Category and brand links for the mega-menu. */
export async function getMenuData() {
  if (!isSupabaseConfigured) return { categories: [], brands: [] };

  const supabase = await createClient();
  const [categories, brands] = await Promise.all([
    supabase.from("categories").select("slug, name, parent_id, image_url")
      .eq("is_active", true).order("sort_order").limit(12),
    supabase.from("brands").select("slug, name").order("sort_order").limit(8),
  ]);

  return {
    categories: (categories.data ?? []).map(c => ({
      slug: c.slug,
      name: c.name,
      // The home page tiles fall back to a stock photo when this is empty.
      imageUrl: c.image_url,
    })),
    brands: brands.data ?? [],
  };
}
