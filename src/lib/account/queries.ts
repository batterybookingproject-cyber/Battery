import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Enums } from "@/types/database";
import type { ImageRow } from "@/lib/catalog/mappers";

/**
 * Customer account reads (documentation section 8.4).
 *
 * Uses the ordinary cookie client throughout, so RLS scopes every row to
 * auth.uid(). None of these queries filter by user id themselves — the
 * database does it, which is why a bug here cannot leak another customer's
 * orders.
 */

export type MyOrder = {
  id: string;
  order_number: string;
  status: Enums<"order_status">;
  payment_status: Enums<"payment_status">;
  grand_total: number;
  placed_at: string | null;
  created_at: string;
  order_items: {
    id: string; title: string; quantity: number; line_total: number;
    products: { product_images: ImageRow[] } | null;
  }[];
};

export async function getMyOrders(): Promise<MyOrder[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(`id, order_number, status, payment_status, grand_total, placed_at, created_at,
       order_items ( id, title, quantity, line_total, products ( product_images ( url, alt_text, is_primary, sort_order ) ) )`)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as MyOrder[];
}

// Omit rather than intersect: the detail view widens order_items, and an
// intersection would keep the narrower shape as well.
export type MyOrderDetail = Omit<MyOrder, "order_items"> & {
  email: string;
  phone: string | null;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  tax_total: number;
  coupon_code: string | null;
  exchange_old_battery: boolean;
  shipping_address: Record<string, string> | null;
  order_items: {
    id: string; title: string; quantity: number; line_total: number;
    sku: string; unit_price: number; warranty_months: string;
    product_id: string | null; variant_id: string | null;
    products: { product_images: ImageRow[] } | null;
  }[];
  order_status_history: { from_status: string | null; to_status: string; changed_at: string }[];
  shipments: { courier_name: string; awb_number: string | null; tracking_url: string | null; shipped_at: string | null }[];
  returns: { id: string; status: string; reason: string; order_item_id: string | null }[];
  warranty_registrations: { id: string; order_item_id: string; expires_at: string }[];
};

export async function getMyOrder(orderNumber: string): Promise<MyOrderDetail | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(`
      id, order_number, status, payment_status, grand_total, placed_at, created_at,
      email, phone, subtotal, discount_total, shipping_total, tax_total, coupon_code,
      exchange_old_battery, shipping_address,
      order_items ( id, title, sku, quantity, unit_price, line_total, warranty_months, product_id, variant_id,
        products ( product_images ( url, alt_text, is_primary, sort_order ) ) ),
      order_status_history ( from_status, to_status, changed_at ),
      shipments ( courier_name, awb_number, tracking_url, shipped_at ),
      returns ( id, status, reason, order_item_id )
    `)
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (!data) return null;

  // Warranty rows are keyed by order item, so fetch them alongside.
  const itemIds = (data.order_items ?? []).map(i => i.id);
  const { data: warranties } = itemIds.length
    ? await supabase.from("warranty_registrations")
        .select("id, order_item_id, expires_at").in("order_item_id", itemIds)
    : { data: [] };

  return { ...data, warranty_registrations: warranties ?? [] } as unknown as MyOrderDetail;
}

export type MyAddress = {
  id: string; type: Enums<"address_type">; name: string; phone: string;
  line1: string; line2: string | null; city: string; state: string;
  pincode: string; country: string; is_default: boolean;
};

export async function getMyAddresses(): Promise<MyAddress[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("addresses")
    .select("id, type, name, phone, line1, line2, city, state, pincode, country, is_default")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []) as MyAddress[];
}

export type WishlistEntry = {
  id: string; added_at: string;
  products: {
    slug: string; title: string; price: number; compare_at_price: number | null;
    tone: string; status: string; core_charge: number;
    product_variants: { id: string; stock_quantity: number }[];
  } | null;
};

export async function getMyWishlist(): Promise<WishlistEntry[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("wishlists")
    .select("id, added_at, products ( slug, title, price, compare_at_price, tone, status, core_charge, product_variants ( id, stock_quantity ) )")
    .order("added_at", { ascending: false });
  return (data ?? []) as unknown as WishlistEntry[];
}

/** Slugs already on the wishlist, so cards can render the filled state. */
export async function getWishlistSlugs(): Promise<Set<string>> {
  if (!isSupabaseConfigured) return new Set();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Set();
  const { data } = await supabase.from("wishlists").select("products ( slug )");
  type Row = { products: { slug: string } | null };
  return new Set(((data ?? []) as unknown as Row[]).flatMap(r => r.products ? [r.products.slug] : []));
}

export type MyWarranty = {
  id: string; serial_number: string | null; registered_at: string; expires_at: string;
  order_items: { title: string; sku: string; orders: { order_number: string } | null } | null;
};

export async function getMyWarranties(): Promise<MyWarranty[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("warranty_registrations")
    .select("id, serial_number, registered_at, expires_at, order_items ( title, sku, orders ( order_number ) )")
    .order("expires_at", { ascending: false });
  return (data ?? []) as unknown as MyWarranty[];
}

/** Delivered items not yet registered, offered on the warranty page. */
export type RegisterableItem = {
  id: string; title: string; sku: string; warranty_months: string;
  orderNumber: string; deliveredAt: string | null;
};

export async function getRegisterableItems(): Promise<RegisterableItem[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();

  const [{ data: orders }, { data: registered }] = await Promise.all([
    supabase.from("orders")
      .select("order_number, status, placed_at, order_items ( id, title, sku, warranty_months )")
      .eq("status", "delivered"),
    supabase.from("warranty_registrations").select("order_item_id"),
  ]);

  const taken = new Set((registered ?? []).map(r => r.order_item_id));
  type OrderRow = {
    order_number: string; placed_at: string | null;
    order_items: { id: string; title: string; sku: string; warranty_months: string }[];
  };

  return ((orders ?? []) as unknown as OrderRow[]).flatMap(order =>
    order.order_items
      .filter(item => !taken.has(item.id) && parseInt(item.warranty_months, 10) > 0)
      .map(item => ({ ...item, orderNumber: order.order_number, deliveredAt: order.placed_at })),
  );
}

export type MyReview = {
  id: string; rating: number; title: string | null; body: string | null;
  status: string; created_at: string;
  products: { title: string; slug: string } | null;
};

export async function getMyReviews(): Promise<MyReview[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, title, body, status, created_at, products ( title, slug )")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as MyReview[];
}

/** Headline figures for the account overview. */
export async function getAccountStats() {
  if (!isSupabaseConfigured) {
    return { activeWarranties: 0, ordersThisYear: 0, wishlistCount: 0, latestWarranty: null as MyWarranty | null };
  }

  const [orders, warranties, wishlist] = await Promise.all([
    getMyOrders(), getMyWarranties(), getMyWishlist(),
  ]);

  const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString();
  const now = Date.now();

  return {
    activeWarranties: warranties.filter(w => Date.parse(w.expires_at) > now).length,
    ordersThisYear: orders.filter(o => (o.placed_at ?? o.created_at) >= yearStart).length,
    wishlistCount: wishlist.length,
    latestWarranty: warranties.find(w => Date.parse(w.expires_at) > now) ?? null,
  };
}
