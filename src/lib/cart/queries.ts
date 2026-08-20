import { cookies } from "next/headers";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { inr } from "@/lib/format";
import { primaryImage } from "@/lib/catalog/mappers";
import {
  calculateTotals, priceLine, exchangeSavings,
  type CouponRule, type OrderTotals, type PricedLine, type ShippingRule,
} from "./pricing";

export const CART_COOKIE = "vl_cart";

export type CartLine = PricedLine & {
  slug: string;
  variantName: string | null;
  category: string;
  capacity: string;
  warrantyMonths: number;
  tone: string;
  stock: number;
  /** Primary uploaded photo, or null for the illustrated fallback. */
  image: string | null;
};

export type Cart = {
  id: string | null;
  lines: CartLine[];
  totals: OrderTotals;
  /** Customer is returning an old battery, so core charges are waived. */
  exchangeOldBattery: boolean;
  /** What the exchange saves, or would save if switched on. */
  exchangeSavings: number;
  itemCount: number;
  /** Formatted for display, so components do not repeat the formatting. */
  display: { subtotal: string; discount: string; shipping: string; tax: string; total: string };
};

export const EMPTY_TOTALS: OrderTotals = {
  subtotal: 0, discountTotal: 0, shippingTotal: 0, taxTotal: 0,
  grandTotal: 0, couponCode: null, couponError: null,
};

export function emptyCart(): Cart {
  return {
    id: null, lines: [], totals: EMPTY_TOTALS, itemCount: 0,
    exchangeOldBattery: false, exchangeSavings: 0,
    display: { subtotal: inr(0), discount: inr(0), shipping: "Free", tax: inr(0), total: inr(0) },
  };
}

/** Guest carts are keyed by an unguessable token in an httpOnly cookie. */
export async function readCartToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(CART_COOKIE)?.value ?? null;
}

type CartItemRow = {
  quantity: number;
  unit_price: number;
  product_variants: {
    id: string;
    variant_name: string;
    sku: string;
    stock_quantity: number;
    products: {
      id: string; slug: string; title: string; tone: string;
      warranty_months: number; is_hazmat: boolean; core_charge: number;
      categories: { name: string } | null;
      tax_classes: { rate_percent: number } | null;
      product_specifications: { spec_key: string; spec_value: string; spec_unit: string | null }[];
      product_images: { url: string; alt_text: string | null; is_primary: boolean; sort_order: number }[];
    } | null;
  } | null;
};

const CART_SELECT = `
  quantity, unit_price,
  product_variants (
    id, variant_name, sku, stock_quantity,
    products (
      id, slug, title, tone, warranty_months, is_hazmat, core_charge,
      categories ( name ),
      tax_classes ( rate_percent ),
      product_specifications ( spec_key, spec_value, spec_unit ),
      product_images ( url, alt_text, is_primary, sort_order )
    )
  )
`;

/** The shipping rule used for quoting. Bengaluru is the default zone. */
async function loadShippingRule(
  supabase: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createServiceRoleClient>,
): Promise<ShippingRule | null> {
  const { data } = await supabase
    .from("shipping_rates")
    .select("amount, free_above_value, hazmat_surcharge, shipping_zones!inner ( name, is_active )")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return {
    amount: data.amount,
    freeAboveValue: data.free_above_value,
    hazmatSurcharge: data.hazmat_surcharge,
  };
}

export async function loadCouponRule(code: string | null): Promise<CouponRule | null> {
  if (!code || !isSupabaseConfigured) return null;

  // Coupons are not readable by customers under RLS, so this runs server side
  // via the service-role client in the order actions. Here we use the normal
  // client and simply get nothing back for anonymous callers.
  const supabase = await createClient();
  const { data } = await supabase
    .from("coupons")
    .select("code, type, value, min_order_value, max_discount, is_active, starts_at, ends_at")
    .ilike("code", code)
    .maybeSingle();

  if (!data || !data.is_active) return null;
  const now = Date.now();
  if (data.starts_at && Date.parse(data.starts_at) > now) return null;
  if (data.ends_at && Date.parse(data.ends_at) < now) return null;

  return {
    code: data.code,
    type: data.type,
    value: data.value,
    minOrderValue: data.min_order_value,
    maxDiscount: data.max_discount,
  };
}

function specOf(specs: { spec_key: string; spec_value: string; spec_unit: string | null }[], key: string) {
  const hit = specs.find(s => s.spec_key === key);
  return hit ? (hit.spec_unit ? `${hit.spec_value} ${hit.spec_unit}` : hit.spec_value) : "";
}

/**
 * The client cart operations should use, and who is asking.
 *
 * Signed in, the cookie client: RLS enforces ownership on every read and write,
 * so nothing here has to be trusted.
 *
 * A guest has no auth.uid() for a policy to match, and the carts policies in
 * migration 0008 deliberately grant anon nothing — guest carts were always
 * meant to be handled server side. The session token lives in an httpOnly
 * cookie the browser cannot read or set, so the server decides which cart is
 * reachable; the service role only carries that decision out.
 */
export async function cartAccess() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) return { db: supabase, user, token: null as string | null };

  const token = await readCartToken();
  const admin = hasServiceRole ? createServiceRoleClient() : null;
  return { db: admin ?? supabase, user: null, token };
}

/**
 * The current cart with priced lines and totals.
 * Returns an empty cart when Supabase is not configured yet.
 */
export async function getCart(): Promise<Cart> {
  if (!isSupabaseConfigured) return emptyCart();

  const { db, user, token } = await cartAccess();

  if (!user && !token) return emptyCart();

  const { data: cart } = user
    ? await db.from("carts").select("id, coupon_code, exchange_old_battery").eq("user_id", user.id).maybeSingle()
    : await db.from("carts").select("id, coupon_code, exchange_old_battery").eq("session_token", token!).maybeSingle();

  if (!cart) return emptyCart();

  const { data: items } = await db.from("cart_items").select(CART_SELECT).eq("cart_id", cart.id);
  const rows = (items ?? []) as unknown as CartItemRow[];
  const exchange = cart.exchange_old_battery ?? false;

  const lines: CartLine[] = rows.flatMap(row => {
    const variant = row.product_variants;
    const product = variant?.products;
    if (!variant || !product) return [];
    return [{
      ...priceLine({
        variantId: variant.id,
        productId: product.id,
        title: product.title,
        sku: variant.sku,
        unitPrice: row.unit_price,
        quantity: row.quantity,
        taxRate: product.tax_classes?.rate_percent ?? 0,
        coreCharge: product.core_charge ?? 0,
        isHazmat: product.is_hazmat,
      }, exchange),
      slug: product.slug,
      variantName: variant.variant_name,
      category: product.categories?.name ?? "Battery",
      capacity: specOf(product.product_specifications, "Capacity"),
      warrantyMonths: product.warranty_months,
      tone: product.tone,
      stock: variant.stock_quantity,
      image: primaryImage(product.product_images)?.url ?? null,
    }];
  });

  const [coupon, shipping] = await Promise.all([
    loadCouponRule(cart.coupon_code),
    loadShippingRule(db),
  ]);

  const totals = calculateTotals(lines, coupon, shipping);

  return {
    id: cart.id,
    lines,
    totals,
    exchangeOldBattery: exchange,
    exchangeSavings: exchangeSavings(lines),
    itemCount: lines.reduce((n, line) => n + line.quantity, 0),
    display: {
      subtotal: inr(totals.subtotal),
      discount: totals.discountTotal > 0 ? `− ${inr(totals.discountTotal)}` : inr(0),
      shipping: totals.shippingTotal > 0 ? inr(totals.shippingTotal) : "Free",
      tax: inr(totals.taxTotal),
      total: inr(totals.grandTotal),
    },
  };
}
