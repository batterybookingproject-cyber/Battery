import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { products as staticProducts } from "@/data/catalog";
import { inr } from "@/lib/format";

/**
 * Everything the product page renders (documentation section 8.2):
 * variants, images, specifications, documents, fitment and reviews.
 *
 * Falls back to the bundled sample product when Supabase is unconfigured, so
 * the page still renders before the database exists.
 */

export type DetailVariant = {
  id: string; name: string; sku: string;
  price: number; priceLabel: string; comparePriceLabel: string | null;
  stock: number; lowStockThreshold: number;
};

export type DetailReview = {
  id: string; rating: number; title: string | null; body: string | null;
  isVerified: boolean; createdAt: string; author: string;
};

export type ProductDetailData = {
  id: string | null;
  slug: string;
  title: string;
  category: string;
  categorySlug: string | null;
  brand: string | null;
  tone: string;
  badge: string | null;
  description: string | null;
  warrantyMonths: number;
  isHazmat: boolean;
  coreCharge: number;
  priceLabel: string;
  comparePriceLabel: string | null;
  discountLabel: string;
  priceWithoutExchangeLabel: string;
  variants: DetailVariant[];
  images: { url: string; alt: string }[];
  specs: { key: string; value: string }[];
  documents: { title: string; url: string; type: string }[];
  fitment: { make: string; model: string; variant: string | null; years: string }[];
  reviews: DetailReview[];
  ratingAverage: number;
  ratingCount: number;
  ratingBreakdown: { stars: number; count: number }[];
  /** The signed-in customer has a delivered order containing this product. */
  canReview: boolean;
  hasReviewed: boolean;
};

const discount = (price: number, compare: number | null) =>
  compare && compare > price ? `${Math.round((1 - price / compare) * 100)}% off` : "";

/** Sample-data shape, used before the database exists. */
function fromStatic(slug: string): ProductDetailData | null {
  const p = staticProducts.find(s => s.slug === slug)
    ?? staticProducts.find(s => slug.includes(s.name.toLowerCase().split(" ")[0]));
  if (!p) return null;

  return {
    id: null, slug: p.slug, title: p.name, category: p.category, categorySlug: null,
    brand: p.name.split(" ")[0], tone: p.tone, badge: p.tag ?? null,
    description: null, warrantyMonths: parseInt(p.warranty, 10) || 0,
    isHazmat: false, coreCharge: p.coreCharge,
    priceLabel: p.price, comparePriceLabel: p.oldPrice, discountLabel: p.discount,
    priceWithoutExchangeLabel: p.priceWithoutExchange,
    variants: [{
      id: "sample", name: "Standard", sku: p.slug.toUpperCase(),
      price: Number(p.price.replace(/[^0-9]/g, "")),
      priceLabel: p.price, comparePriceLabel: p.oldPrice,
      stock: p.stock, lowStockThreshold: 5,
    }],
    images: [], specs: [{ key: "Capacity", value: p.spec }, { key: "Warranty", value: p.warranty }],
    documents: [], fitment: [], reviews: [],
    ratingAverage: 0, ratingCount: 0, ratingBreakdown: [],
    canReview: false, hasReviewed: false,
  };
}

export async function getProductDetail(slug: string): Promise<ProductDetailData | null> {
  if (!isSupabaseConfigured) return fromStatic(slug);

  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(`
      id, slug, title, description, short_description, tone, badge, price, compare_at_price,
      warranty_months, is_hazmat, core_charge,
      brands ( name ),
      categories ( name, slug ),
      product_variants ( id, variant_name, sku, price, compare_at_price, stock_quantity, low_stock_threshold, is_default ),
      product_images ( url, alt_text, sort_order, is_primary ),
      product_specifications ( spec_key, spec_value, spec_unit, display_order ),
      product_documents ( title, file_url, file_type ),
      product_fitment ( vehicles ( make, model, variant, year_from, year_to ) )
    `)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (!data) return null;

  type Row = typeof data & {
    brands: { name: string } | null;
    categories: { name: string; slug: string } | null;
    product_variants: { id: string; variant_name: string; sku: string; price: number; compare_at_price: number | null; stock_quantity: number; low_stock_threshold: number; is_default: boolean }[];
    product_images: { url: string; alt_text: string; sort_order: number; is_primary: boolean }[];
    product_specifications: { spec_key: string; spec_value: string; spec_unit: string | null; display_order: number }[];
    product_documents: { title: string; file_url: string; file_type: string }[];
    product_fitment: { vehicles: { make: string; model: string; variant: string | null; year_from: number | null; year_to: number | null } | null }[];
  };
  const row = data as unknown as Row;

  // Reviews are a separate read so an unapproved one can never leak in.
  const { data: reviewRows } = await supabase
    .from("reviews")
    .select("id, rating, title, body, is_verified_purchase, created_at, profiles ( full_name )")
    .eq("product_id", row.id)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  type ReviewRow = {
    id: string; rating: number; title: string | null; body: string | null;
    is_verified_purchase: boolean; created_at: string;
    profiles: { full_name: string | null } | null;
  };
  const reviews: DetailReview[] = ((reviewRows ?? []) as unknown as ReviewRow[]).map(r => ({
    id: r.id, rating: r.rating, title: r.title, body: r.body,
    isVerified: r.is_verified_purchase, createdAt: r.created_at,
    author: r.profiles?.full_name ?? "Verified customer",
  }));

  const ratingCount = reviews.length;
  const ratingAverage = ratingCount
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / ratingCount) * 10) / 10
    : 0;
  const ratingBreakdown = [5, 4, 3, 2, 1].map(stars => ({
    stars, count: reviews.filter(r => r.rating === stars).length,
  }));

  // Review eligibility: a delivered order of this product, not already reviewed.
  const { data: { user } } = await supabase.auth.getUser();
  let canReview = false, hasReviewed = false;
  if (user) {
    const [{ data: purchased }, { data: mine }] = await Promise.all([
      supabase.from("order_items")
        .select("id, orders!inner ( status )")
        .eq("product_id", row.id)
        .eq("orders.status", "delivered")
        .limit(1),
      supabase.from("reviews").select("id").eq("product_id", row.id).limit(1),
    ]);
    canReview = (purchased ?? []).length > 0;
    hasReviewed = (mine ?? []).length > 0;
  }

  const variants: DetailVariant[] = row.product_variants
    .slice()
    .sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.price - b.price)
    .map(v => ({
      id: v.id, name: v.variant_name, sku: v.sku, price: v.price,
      priceLabel: inr(v.price),
      comparePriceLabel: v.compare_at_price ? inr(v.compare_at_price) : null,
      stock: v.stock_quantity, lowStockThreshold: v.low_stock_threshold,
    }));

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.categories?.name ?? "Battery",
    categorySlug: row.categories?.slug ?? null,
    brand: row.brands?.name ?? null,
    tone: row.tone,
    badge: row.badge,
    description: row.description ?? row.short_description,
    warrantyMonths: row.warranty_months,
    isHazmat: row.is_hazmat,
    coreCharge: Number(row.core_charge ?? 0),
    priceLabel: inr(row.price),
    comparePriceLabel: row.compare_at_price ? inr(row.compare_at_price) : null,
    discountLabel: discount(row.price, row.compare_at_price),
    priceWithoutExchangeLabel: inr(row.price + Number(row.core_charge ?? 0)),
    variants,
    images: row.product_images
      .slice()
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
      .map(i => ({ url: i.url, alt: i.alt_text || row.title })),
    specs: row.product_specifications
      .slice()
      .sort((a, b) => a.display_order - b.display_order)
      .map(s => ({ key: s.spec_key, value: s.spec_unit ? `${s.spec_value} ${s.spec_unit}` : s.spec_value })),
    documents: row.product_documents.map(d => ({ title: d.title, url: d.file_url, type: d.file_type })),
    fitment: row.product_fitment.flatMap(f => f.vehicles ? [{
      make: f.vehicles.make, model: f.vehicles.model, variant: f.vehicles.variant,
      years: f.vehicles.year_from && f.vehicles.year_to ? `${f.vehicles.year_from}–${f.vehicles.year_to}` : "",
    }] : []),
    reviews,
    ratingAverage,
    ratingCount,
    ratingBreakdown,
    canReview,
    hasReviewed,
  };
}

/** Same-category products, for the cross-sell row. */
export async function getRelatedProducts(slug: string, categorySlug: string | null, limit = 4) {
  if (!isSupabaseConfigured || !categorySlug) return [];
  const { getCatalogProducts } = await import("./queries");
  const rows = await getCatalogProducts({ categorySlug, limit: limit + 1 });
  return rows.filter(p => p.slug !== slug).slice(0, limit);
}
