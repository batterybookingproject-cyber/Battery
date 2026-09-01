"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { CART_COOKIE, cartAccess } from "./queries";

export type CartActionState = { error?: string; message?: string };

const variantId = z.uuid("Unknown product.");
const quantity = z.coerce.number().int().min(0).max(20);

/**
 * Finds the caller's cart, creating one if needed.
 * Signed-in users get a cart keyed to their id; guests get an httpOnly cookie
 * holding an unguessable token.
 */
/**
 * Service-role client for guest carts, or null when the key is absent.
 *
 * Returning null rather than throwing means a half-configured deployment shows
 * "could not open a cart" instead of a 500 on every add-to-cart.
 */
function guestClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    return createServiceRoleClient();
  } catch {
    return null;
  }
}

async function resolveCart(): Promise<{ id: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const store = await cookies();

  // Signed in: the cookie client, so RLS still enforces ownership on every
  // read and write. Nothing here has to be trusted.
  if (user) {
    const { data: existing } = await supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle();
    if (existing) return existing;
    const { data: created, error } = await supabase
      .from("carts").insert({ user_id: user.id }).select("id").maybeSingle();
    
    if (error) {
      throw new Error(`User cart creation failed: ${error.message}`);
    }
    return created ?? null;
  }

  // Guest: there is no auth.uid() to match a policy against, so the carts
  // policies in 0008 deliberately grant anon nothing at all and guest carts go
  // through the service role instead. The token comes from an httpOnly cookie
  // the browser cannot read or set, so the server — not the request — decides
  // which cart is reachable.
  const admin = guestClient();
  if (!admin) {
    throw new Error("Server configuration error: missing service role key for guest carts.");
  }

  let token = store.get(CART_COOKIE)?.value;
  if (token) {
    const { data: existing } = await admin.from("carts").select("id").eq("session_token", token).maybeSingle();
    if (existing) return existing;
  }

  token = crypto.randomUUID();
  try {
    store.set(CART_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch (err: any) {
    throw new Error(`Failed to set cart cookie: ${err.message}`);
  }

  const { data: created, error } = await admin
    .from("carts").insert({ session_token: token }).select("id").maybeSingle();
    
  if (error) {
    throw new Error(`Guest cart creation failed: ${error.message}`);
  }
  return created ?? null;
}

export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsedVariant = variantId.safeParse(formData.get("variantId"));
  const parsedQty = quantity.safeParse(formData.get("quantity") ?? 1);
  if (!parsedVariant.success) return { error: "That product is no longer available." };
  const qty = Math.max(1, parsedQty.success ? parsedQty.data : 1);

  // The catalogue is world-readable, so the price lookup uses the ordinary
  // client; the cart writes below need whichever client owns this cart.
  const supabase = await createClient();
  const { db } = await cartAccess();

  // Price is captured from the catalogue, never from the form — otherwise the
  // browser could name its own price.
  const { data: variant } = await supabase
    .from("product_variants")
    .select("id, price, stock_quantity")
    .eq("id", parsedVariant.data)
    .maybeSingle();

  if (!variant) return { error: "That product is no longer available." };
  if (variant.stock_quantity < 1) return { error: "That battery is out of stock." };

  let cart;
  try {
    cart = await resolveCart();
  } catch (err: any) {
    return { error: err.message || "Could not open a cart. Please try again." };
  }
  
  if (!cart) return { error: "Could not open a cart. Please try again." };

  const { data: existing } = await db
    .from("cart_items").select("id, quantity")
    .eq("cart_id", cart.id).eq("variant_id", variant.id).maybeSingle();

  const wanted = Math.min((existing?.quantity ?? 0) + qty, variant.stock_quantity);

  const { error } = existing
    ? await db.from("cart_items").update({ quantity: wanted, unit_price: variant.price }).eq("id", existing.id)
    : await db.from("cart_items").insert({
        cart_id: cart.id, variant_id: variant.id, quantity: wanted, unit_price: variant.price,
      });

  if (error) return { error: "Could not add that to your cart." };

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { message: "Added to your cart." };
}

export async function updateCartQuantity(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsedVariant = variantId.safeParse(formData.get("variantId"));
  const parsedQty = quantity.safeParse(formData.get("quantity"));
  if (!parsedVariant.success || !parsedQty.success) return { error: "Could not update that line." };

  const { db: supabase } = await cartAccess();
  const cart = await resolveCart();
  if (!cart) return { error: "Your cart has expired." };

  if (parsedQty.data === 0) {
    await supabase.from("cart_items").delete().eq("cart_id", cart.id).eq("variant_id", parsedVariant.data);
  } else {
    const { data: variant } = await supabase
      .from("product_variants").select("stock_quantity").eq("id", parsedVariant.data).maybeSingle();
    const capped = Math.min(parsedQty.data, variant?.stock_quantity ?? parsedQty.data);
    await supabase.from("cart_items").update({ quantity: capped })
      .eq("cart_id", cart.id).eq("variant_id", parsedVariant.data);
  }

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return {};
}

export async function removeFromCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const next = new FormData();
  next.set("variantId", String(formData.get("variantId") ?? ""));
  next.set("quantity", "0");
  return updateCartQuantity(_prev, next);
}

export async function applyCouponCode(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const { db: supabase } = await cartAccess();
  const cart = await resolveCart();
  if (!cart) return { error: "Your cart has expired." };

  // Clearing the coupon
  if (!code) {
    await supabase.from("carts").update({ coupon_code: null }).eq("id", cart.id);
    revalidatePath("/cart");
    revalidatePath("/checkout");
    return { message: "Coupon removed." };
  }

  // Validate the coupon exists and is usable
  const admin = hasServiceRole ? createServiceRoleClient() : supabase;
  const { data: coupon } = await admin
    .from("coupons")
    .select("code, is_active, starts_at, ends_at, times_used, usage_limit")
    .ilike("code", code)
    .maybeSingle();

  if (!coupon) return { error: `Coupon "${code}" not found.` };
  if (!coupon.is_active) return { error: "This coupon is no longer active." };

  const now = Date.now();
  if (coupon.starts_at && Date.parse(coupon.starts_at) > now) {
    return { error: "This coupon is not valid yet." };
  }
  if (coupon.ends_at && Date.parse(coupon.ends_at) < now) {
    return { error: "This coupon has expired." };
  }
  if (coupon.usage_limit !== null && coupon.times_used >= coupon.usage_limit) {
    return { error: "This coupon has reached its usage limit." };
  }

  await supabase.from("carts").update({ coupon_code: coupon.code }).eq("id", cart.id);

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { message: `Coupon "${coupon.code}" applied! 🎉` };
}

/**
 * Moves a guest cart onto the account after sign-in (section 8.3).
 * Called from the auth flow; safe to run when there is nothing to merge.
 */
export async function mergeGuestCart(userId: string): Promise<void> {
  if (!isSupabaseConfigured) return;

  const store = await cookies();
  const token = store.get(CART_COOKIE)?.value;
  if (!token) return;

  // Reads and rewrites a guest cart by its token, which no policy grants — the
  // same server-side path guest carts always take.
  const supabase = guestClient() ?? await createClient();
  const { data: guestCart } = await supabase
    .from("carts").select("id").eq("session_token", token).maybeSingle();
  if (!guestCart) return;

  const { data: userCart } = await supabase
    .from("carts").select("id").eq("user_id", userId).maybeSingle();

  if (!userCart) {
    // No account cart yet: just claim the guest one.
    await supabase.from("carts").update({ user_id: userId, session_token: null }).eq("id", guestCart.id);
  } else {
    const { data: guestItems } = await supabase
      .from("cart_items").select("variant_id, quantity, unit_price").eq("cart_id", guestCart.id);

    for (const item of guestItems ?? []) {
      const { data: existing } = await supabase
        .from("cart_items").select("id, quantity")
        .eq("cart_id", userCart.id).eq("variant_id", item.variant_id).maybeSingle();

      if (existing) {
        await supabase.from("cart_items")
          .update({ quantity: existing.quantity + item.quantity }).eq("id", existing.id);
      } else {
        await supabase.from("cart_items").insert({ ...item, cart_id: userCart.id });
      }
    }
    await supabase.from("carts").delete().eq("id", guestCart.id);
  }

  store.delete(CART_COOKIE);
  revalidatePath("/cart");
}

/**
 * Records whether the customer is handing back an old battery.
 *
 * Indian battery retail quotes both figures: the headline price assumes the
 * old battery comes back, and a core charge applies when it does not. Until
 * this existed every basket was silently priced the expensive way.
 */
export async function setBatteryExchange(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const exchange = String(formData.get("exchange") ?? "") === "yes";

  const { db: supabase } = await cartAccess();
  const cart = await resolveCart();
  if (!cart) return { error: "Your cart has expired." };

  const { error } = await supabase
    .from("carts")
    .update({ exchange_old_battery: exchange })
    .eq("id", cart.id);

  if (error) return { error: "Could not update the exchange." };

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return {
    message: exchange
      ? "Exchange applied — the core charge has been removed."
      : "Exchange removed — the core charge applies.",
  };
}
