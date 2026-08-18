import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Sales reporting (documentation section 7, module 24).
 *
 * Aggregated in the application rather than in SQL views so the shapes stay
 * easy to follow and easy to export. Volumes here are order-line scale, not
 * event scale.
 */

export type ReportRange = "7d" | "30d" | "90d" | "year";

export const RANGE_LABELS: Record<ReportRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  year: "This year",
};

export function rangeStart(range: ReportRange): Date {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  if (range === "year") from.setMonth(0, 1);
  else from.setDate(from.getDate() - ({ "7d": 7, "30d": 30, "90d": 90 })[range]);
  return from;
}

export type ReportData = {
  range: ReportRange;
  orderCount: number;
  revenue: number;
  averageOrder: number;
  taxCollected: number;
  discountGiven: number;
  shippingCollected: number;
  byDay: { date: string; revenue: number; orders: number }[];
  byCategory: { name: string; units: number; revenue: number }[];
  byBrand: { name: string; units: number; revenue: number }[];
  byProduct: { title: string; sku: string; units: number; revenue: number }[];
  byCoupon: { code: string; uses: number; discount: number }[];
};

const EMPTY = (range: ReportRange): ReportData => ({
  range, orderCount: 0, revenue: 0, averageOrder: 0,
  taxCollected: 0, discountGiven: 0, shippingCollected: 0,
  byDay: [], byCategory: [], byBrand: [], byProduct: [], byCoupon: [],
});

export async function getReport(range: ReportRange = "30d"): Promise<ReportData> {
  if (!isSupabaseConfigured) return EMPTY(range);

  const supabase = await createClient();
  const from = rangeStart(range).toISOString();

  const { data: orders } = await supabase
    .from("orders")
    .select(`
      id, grand_total, tax_total, discount_total, shipping_total, coupon_code, placed_at,
      order_items ( title, sku, quantity, line_total,
        products ( categories ( name ), brands ( name ) ) )
    `)
    .eq("payment_status", "paid")
    .gte("placed_at", from);

  type Item = {
    title: string; sku: string; quantity: number; line_total: number;
    products: { categories: { name: string } | null; brands: { name: string } | null } | null;
  };
  type Order = {
    id: string; grand_total: number; tax_total: number; discount_total: number;
    shipping_total: number; coupon_code: string | null; placed_at: string | null;
    order_items: Item[];
  };

  const rows = (orders ?? []) as unknown as Order[];
  if (rows.length === 0) return EMPTY(range);

  const revenue = rows.reduce((s, o) => s + Number(o.grand_total), 0);

  const day = new Map<string, { revenue: number; orders: number }>();
  const category = new Map<string, { units: number; revenue: number }>();
  const brand = new Map<string, { units: number; revenue: number }>();
  const product = new Map<string, { title: string; sku: string; units: number; revenue: number }>();
  const coupon = new Map<string, { uses: number; discount: number }>();

  for (const order of rows) {
    const key = (order.placed_at ?? "").slice(0, 10);
    const d = day.get(key) ?? { revenue: 0, orders: 0 };
    d.revenue += Number(order.grand_total);
    d.orders += 1;
    day.set(key, d);

    if (order.coupon_code) {
      const c = coupon.get(order.coupon_code) ?? { uses: 0, discount: 0 };
      c.uses += 1;
      c.discount += Number(order.discount_total);
      coupon.set(order.coupon_code, c);
    }

    for (const item of order.order_items ?? []) {
      const units = item.quantity;
      const value = Number(item.line_total);

      const categoryName = item.products?.categories?.name ?? "Uncategorised";
      const c = category.get(categoryName) ?? { units: 0, revenue: 0 };
      c.units += units; c.revenue += value; category.set(categoryName, c);

      const brandName = item.products?.brands?.name ?? "Unbranded";
      const b = brand.get(brandName) ?? { units: 0, revenue: 0 };
      b.units += units; b.revenue += value; brand.set(brandName, b);

      const p = product.get(item.sku) ?? { title: item.title, sku: item.sku, units: 0, revenue: 0 };
      p.units += units; p.revenue += value; product.set(item.sku, p);
    }
  }

  const byValue = <T extends { revenue: number }>(list: T[]) =>
    list.sort((a, b) => b.revenue - a.revenue);

  return {
    range,
    orderCount: rows.length,
    revenue,
    averageOrder: revenue / rows.length,
    taxCollected: rows.reduce((s, o) => s + Number(o.tax_total), 0),
    discountGiven: rows.reduce((s, o) => s + Number(o.discount_total), 0),
    shippingCollected: rows.reduce((s, o) => s + Number(o.shipping_total), 0),
    byDay: [...day.entries()].map(([date, v]) => ({ date, ...v })).sort((a, b) => a.date.localeCompare(b.date)),
    byCategory: byValue([...category.entries()].map(([name, v]) => ({ name, ...v }))),
    byBrand: byValue([...brand.entries()].map(([name, v]) => ({ name, ...v }))),
    byProduct: byValue([...product.values()]).slice(0, 25),
    byCoupon: [...coupon.entries()].map(([code, v]) => ({ code, ...v })).sort((a, b) => b.uses - a.uses),
  };
}

/** RFC 4180 quoting, so a product name containing a comma cannot shift columns. */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n");
}
