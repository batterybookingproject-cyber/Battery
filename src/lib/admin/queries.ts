import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Enums } from "@/types/database";
import type { ImageRow } from "@/lib/catalog/mappers";

/**
 * Admin panel reads.
 *
 * Deliberately uses the ordinary cookie client, not the service role: RLS then
 * enforces the section 12.2 role matrix for free. A support user querying
 * products gets what support is allowed to see, no more.
 *
 * Everything degrades to empty when Supabase is not configured, so the panel
 * still renders before the database exists.
 */

export type OrderRow = {
  id: string;
  order_number: string;
  email: string;
  status: Enums<"order_status">;
  payment_status: Enums<"payment_status">;
  payment_method: Enums<"payment_method"> | null;
  grand_total: number;
  created_at: string;
  placed_at: string | null;
};

export type DashboardData = {
  revenueToday: number;
  revenueMonth: number;
  ordersToday: number;
  averageOrder: number;
  pendingCount: number;
  lowStockCount: number;
  recentOrders: OrderRow[];
  lowStock: { id: string; sku: string; title: string; stock: number; threshold: number }[];
  topProducts: { title: string; units: number; revenue: number }[];
  revenueSeries: number[];
};

const EMPTY_DASHBOARD: DashboardData = {
  revenueToday: 0, revenueMonth: 0, ordersToday: 0, averageOrder: 0,
  pendingCount: 0, lowStockCount: 0,
  recentOrders: [], lowStock: [], topProducts: [], revenueSeries: [],
};

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };
const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.toISOString(); };

export async function getDashboard(): Promise<DashboardData> {
  if (!isSupabaseConfigured) return EMPTY_DASHBOARD;

  const supabase = await createClient();
  const monthStart = startOfMonth();

  const [paidMonth, recent, variants, items] = await Promise.all([
    supabase.from("orders")
      .select("grand_total, placed_at")
      .eq("payment_status", "paid")
      .gte("placed_at", monthStart),
    supabase.from("orders")
      .select("id, order_number, email, status, payment_status, payment_method, grand_total, created_at, placed_at")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("product_variants")
      .select("id, sku, stock_quantity, low_stock_threshold, products ( title )")
      .order("stock_quantity")
      .limit(60),
    supabase.from("order_items").select("title, quantity, line_total").limit(1000),
  ]);

  const paid = paidMonth.data ?? [];
  const todayStart = startOfToday();
  const todayOrders = paid.filter(o => o.placed_at && o.placed_at >= todayStart);

  const revenueToday = todayOrders.reduce((sum, o) => sum + Number(o.grand_total), 0);
  const revenueMonth = paid.reduce((sum, o) => sum + Number(o.grand_total), 0);
  const averageOrder = paid.length ? revenueMonth / paid.length : 0;

  // Revenue for the last 12 days, oldest first, for the bar chart.
  const series: number[] = [];
  for (let day = 11; day >= 0; day--) {
    const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - day);
    const to = new Date(from); to.setDate(to.getDate() + 1);
    series.push(paid
      .filter(o => o.placed_at && o.placed_at >= from.toISOString() && o.placed_at < to.toISOString())
      .reduce((sum, o) => sum + Number(o.grand_total), 0));
  }

  type VariantRow = {
    id: string; sku: string; stock_quantity: number; low_stock_threshold: number;
    products: { title: string } | null;
  };
  const lowStockAll = ((variants.data ?? []) as unknown as VariantRow[])
    .filter(v => v.stock_quantity <= v.low_stock_threshold)
    .map(v => ({
      id: v.id, sku: v.sku, title: v.products?.title ?? v.sku,
      stock: v.stock_quantity, threshold: v.low_stock_threshold,
    }));

  const byTitle = new Map<string, { title: string; units: number; revenue: number }>();
  for (const item of items.data ?? []) {
    const hit = byTitle.get(item.title) ?? { title: item.title, units: 0, revenue: 0 };
    hit.units += item.quantity;
    hit.revenue += Number(item.line_total);
    byTitle.set(item.title, hit);
  }

  const recentOrders = (recent.data ?? []) as OrderRow[];

  return {
    revenueToday,
    revenueMonth,
    ordersToday: todayOrders.length,
    averageOrder,
    pendingCount: recentOrders.filter(o => o.status === "pending").length,
    lowStockCount: lowStockAll.length,
    recentOrders: recentOrders.slice(0, 6),
    lowStock: lowStockAll.slice(0, 5),
    topProducts: [...byTitle.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    revenueSeries: series,
  };
}

export async function getOrders(
  { status, query, limit = 60 }: { status?: string; query?: string; limit?: number } = {},
): Promise<OrderRow[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  let q = supabase.from("orders")
    .select("id, order_number, email, status, payment_status, payment_method, grand_total, created_at, placed_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status && status !== "all") q = q.eq("status", status as Enums<"order_status">);
  if (query) q = q.or(`order_number.ilike.%${query}%,email.ilike.%${query}%`);

  const { data } = await q;
  return (data ?? []) as OrderRow[];
}

export type OrderDetail = OrderRow & {
  phone: string | null;
  shipping_address: Record<string, string> | null;
  installation_slot: { date: string; hour: number } | null;
  subtotal: number; discount_total: number; shipping_total: number; tax_total: number;
  coupon_code: string | null; internal_note: string | null;
  exchange_old_battery: boolean;
  order_items: {
    id: string; title: string; sku: string; quantity: number;
    unit_price: number; line_total: number; core_charge: number;
    warranty_months: string; variant_name: string | null;
    products: {
      slug: string;
      brands: { name: string } | null;
      product_images: ImageRow[];
      product_specifications: { spec_key: string; spec_value: string; spec_unit: string | null }[];
    } | null;
  }[];
  order_status_history: { from_status: string | null; to_status: string; changed_at: string; note: string | null }[];
  shipments: { id: string; courier_name: string; awb_number: string | null; tracking_url: string | null; shipped_at: string | null }[];
  payments: { gateway: string; gateway_payment_id: string | null; amount: number; status: string }[];
};

export async function getOrderDetail(orderNumber: string): Promise<OrderDetail | null> {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data } = await supabase.from("orders").select(`
      id, order_number, email, phone, status, payment_status, payment_method,
      grand_total, subtotal, discount_total, shipping_total, tax_total,
      coupon_code, internal_note, created_at, placed_at, shipping_address,
      exchange_old_battery, installation_slot,
      order_items (
        id, title, sku, quantity, unit_price, line_total, core_charge,
        warranty_months, variant_name,
        products (
          slug,
          brands ( name ),
          product_images ( url, alt_text, is_primary, sort_order ),
          product_specifications ( spec_key, spec_value, spec_unit )
        )
      ),
      order_status_history ( from_status, to_status, changed_at, note ),
      shipments ( id, courier_name, awb_number, tracking_url, shipped_at ),
      payments ( gateway, gateway_payment_id, amount, status )
    `).eq("order_number", orderNumber).maybeSingle();

  return (data as unknown as OrderDetail) ?? null;
}

export type AdminProduct = {
  id: string; slug: string; title: string; sku: string;
  price: number; status: Enums<"product_status">; is_featured: boolean;
  brands: { name: string } | null;
  categories: { name: string } | null;
  product_variants: { id: string; sku: string; stock_quantity: number; low_stock_threshold: number }[];
  product_images: { url: string; alt_text: string | null; is_primary: boolean; sort_order: number }[];
};

export async function getAdminProducts(
  { query, status, limit = 100 }: { query?: string; status?: string; limit?: number } = {},
): Promise<AdminProduct[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  let q = supabase.from("products")
    .select(`id, slug, title, sku, price, status, is_featured,
             brands ( name ), categories ( name ),
             product_variants ( id, sku, stock_quantity, low_stock_threshold ),
             product_images ( url, alt_text, is_primary, sort_order )`)
    .order("title")
    .limit(limit);

  if (status && status !== "all") q = q.eq("status", status as Enums<"product_status">);
  if (query) q = q.or(`title.ilike.%${query}%,sku.ilike.%${query}%`);

  const { data } = await q;
  return (data ?? []) as unknown as AdminProduct[];
}

export type CustomerRow = {
  id: string; full_name: string | null; phone: string | null;
  role: Enums<"user_role">; status: Enums<"user_status">; created_at: string;
  orderCount: number; lifetimeValue: number; email: string;
};

export async function getCustomers(limit = 100): Promise<CustomerRow[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  const serviceClient = createServiceRoleClient();

  const [profiles, orders, authUsers] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, role, status, created_at").limit(limit),
    supabase.from("orders").select("user_id, email, grand_total, payment_status"),
    serviceClient.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  // Build a map of user_id → email from auth.users
  const emailMap = new Map<string, string>();
  for (const user of authUsers.data?.users ?? []) {
    if (user.email) emailMap.set(user.id, user.email);
  }

  const stats = new Map<string, { count: number; value: number; email: string }>();
  for (const order of orders.data ?? []) {
    if (!order.user_id) continue;
    const hit = stats.get(order.user_id) ?? { count: 0, value: 0, email: order.email };
    hit.count += 1;
    if (order.payment_status === "paid") hit.value += Number(order.grand_total);
    hit.email = order.email;
    stats.set(order.user_id, hit);
  }

  return (profiles.data ?? []).map(p => ({
    ...p,
    orderCount: stats.get(p.id)?.count ?? 0,
    lifetimeValue: stats.get(p.id)?.value ?? 0,
    email: emailMap.get(p.id) ?? stats.get(p.id)?.email ?? "—",
  })).sort((a, b) => b.lifetimeValue - a.lifetimeValue);
}

export type InventoryRow = {
  id: string; sku: string; variant_name: string;
  stock_quantity: number; low_stock_threshold: number;
  products: { title: string; slug: string } | null;
};

export async function getInventory(limit = 200): Promise<InventoryRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("product_variants")
    .select("id, sku, variant_name, stock_quantity, low_stock_threshold, products ( title, slug )")
    .order("stock_quantity")
    .limit(limit);
  return (data ?? []) as unknown as InventoryRow[];
}

export type MovementRow = {
  id: string; change_qty: number; reason: string; note: string | null; created_at: string;
  product_variants: { sku: string; products: { title: string } | null } | null;
};

export async function getStockMovements(limit = 40): Promise<MovementRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("inventory_movements")
    .select("id, change_qty, reason, note, created_at, product_variants ( sku, products ( title ) )")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as MovementRow[];
}

export type AuditRow = {
  id: string; action: string; entity_type: string; entity_id: string | null;
  created_at: string; profiles: { full_name: string | null } | null;
};

export async function getAuditLog(limit = 80): Promise<AuditRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("audit_logs")
    .select("id, action, entity_type, entity_id, created_at, profiles ( full_name )")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as AuditRow[];
}

/** Simple read-only listings for the smaller modules. */
export async function getCoupons() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("coupons")
    .select("id, code, type, value, min_order_value, times_used, usage_limit, is_active, ends_at")
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getReturns() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("returns")
    .select("id, reason, status, requested_at, orders ( order_number, email )")
    .order("requested_at", { ascending: false });
  return (data ?? []) as unknown as {
    id: string; reason: string; status: string; requested_at: string;
    orders: { order_number: string; email: string } | null;
  }[];
}

export async function getReviews() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("reviews")
    .select("id, rating, title, body, status, is_verified_purchase, created_at, products ( title )")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as {
    id: string; rating: number; title: string | null; body: string | null;
    status: string; is_verified_purchase: boolean; created_at: string;
    products: { title: string } | null;
  }[];
}

export async function getEnquiries() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("enquiries")
    .select("id, name, email, subject, message, status, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getSubscribers() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("newsletter_subscribers")
    .select("id, email, is_subscribed, subscribed_at")
    .order("subscribed_at", { ascending: false });
  return data ?? [];
}

export async function getStaff() {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("profiles")
    .select("id, full_name, role, status, created_at")
    .neq("role", "customer")
    .order("role");
  return data ?? [];
}
