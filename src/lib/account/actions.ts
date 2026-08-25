"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export type AccountState = { error?: string; message?: string };

/**
 * Customer account mutations (documentation section 8.4).
 *
 * All of these go through the ordinary cookie client, so RLS decides what may
 * be written. Every policy involved is scoped to auth.uid(), which is why none
 * of these functions need to filter by user id themselves — and why a mistake
 * here cannot touch someone else's rows.
 */
async function requireUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

// --- wishlist ---------------------------------------------------------------

export async function toggleWishlist(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const slug = String(formData.get("slug") ?? "");
  if (!slug) return { error: "Unknown product." };

  const userId = await requireUserId();
  if (!userId) return { error: "Sign in to save products." };

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products").select("id, title").eq("slug", slug).maybeSingle();
  if (!product) return { error: "That product is no longer available." };

  const { data: existing } = await supabase
    .from("wishlists").select("id").eq("product_id", product.id).maybeSingle();

  if (existing) {
    await supabase.from("wishlists").delete().eq("id", existing.id);
    revalidatePath("/account/wishlist");
    return { message: `Removed ${product.title} from your wishlist.` };
  }

  const { error } = await supabase.from("wishlists").insert({ user_id: userId, product_id: product.id });
  if (error) return { error: "Could not save that product." };

  revalidatePath("/account/wishlist");
  return { message: `Saved ${product.title}.` };
}

// --- address book -----------------------------------------------------------

const addressSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  line1: z.string().trim().min(5, "Enter the address.").max(200),
  line2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(2, "Enter a city.").max(60),
  state: z.string().trim().min(2, "Enter a state.").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode."),
  type: z.enum(["shipping", "billing"]).default("shipping"),
});

export async function saveAddress(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const userId = await requireUserId();
  if (!userId) return { error: "Please sign in again." };

  const parsed = addressSchema.safeParse({
    name: formData.get("name"), phone: formData.get("phone"),
    line1: formData.get("line1"), line2: formData.get("line2") ?? "",
    city: formData.get("city"), state: formData.get("state"),
    pincode: formData.get("pincode"), type: formData.get("type") ?? "shipping",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the address." };

  const id = String(formData.get("addressId") ?? "");
  const supabase = await createClient();
  const row = { ...parsed.data, line2: parsed.data.line2 || null, user_id: userId };

  const { error } = id
    ? await supabase.from("addresses").update(row).eq("id", id)
    : await supabase.from("addresses").insert(row);

  if (error) return { error: "Could not save that address." };

  revalidatePath("/account/addresses");
  return { message: id ? "Address updated." : "Address saved." };
}

export async function deleteAddress(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const id = String(formData.get("addressId") ?? "");
  if (!id) return { error: "Unknown address." };

  const supabase = await createClient();
  const { error } = await supabase.from("addresses").delete().eq("id", id);
  if (error) return { error: "Could not remove that address." };

  revalidatePath("/account/addresses");
  return { message: "Address removed." };
}

export async function setDefaultAddress(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const userId = await requireUserId();
  if (!userId) return { error: "Please sign in again." };

  const id = String(formData.get("addressId") ?? "");
  const parsedType = z.enum(["shipping", "billing"]).safeParse(formData.get("type") ?? "shipping");
  if (!id || !parsedType.success) return { error: "Unknown address." };

  const supabase = await createClient();
  // A partial unique index allows only one default per type, so clear the old
  // one before setting the new.
  await supabase.from("addresses").update({ is_default: false })
    .eq("user_id", userId).eq("type", parsedType.data).eq("is_default", true);

  const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id);
  if (error) return { error: "Could not set that as default." };

  revalidatePath("/account/addresses");
  return { message: "Default address updated." };
}

// --- warranty ---------------------------------------------------------------

export async function registerWarranty(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const userId = await requireUserId();
  if (!userId) return { error: "Please sign in again." };

  const orderItemId = String(formData.get("orderItemId") ?? "");
  const serial = String(formData.get("serialNumber") ?? "").trim() || null;
  if (!orderItemId) return { error: "Pick a battery to register." };

  const supabase = await createClient();

  // Warranty runs from delivery, so read the term and the date off the order.
  const { data: item } = await supabase
    .from("order_items")
    .select("warranty_months, title, orders ( placed_at, status )")
    .eq("id", orderItemId)
    .maybeSingle();

  if (!item) return { error: "That order line was not found." };

  type WithOrder = { warranty_months: string; title: string; orders: { placed_at: string | null; status: string } | null };
  const row = item as unknown as WithOrder;
  if (row.orders?.status !== "delivered") {
    return { error: "You can register the warranty once the order is delivered." };
  }

  const start = row.orders?.placed_at ? new Date(row.orders.placed_at) : new Date();
  const expires = new Date(start);
  expires.setMonth(expires.getMonth() + (parseInt(row.warranty_months, 10) || 0));

  const { error } = await supabase.from("warranty_registrations").insert({
    user_id: userId,
    order_item_id: orderItemId,
    serial_number: serial,
    expires_at: expires.toISOString(),
  });

  if (error) {
    // A unique index on order_item_id means this is almost always a re-submit.
    return { error: "That battery is already registered." };
  }

  revalidatePath("/account/warranty");
  return { message: `${row.title} registered until ${expires.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.` };
}

// --- returns ----------------------------------------------------------------

export async function requestReturn(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const userId = await requireUserId();
  if (!userId) return { error: "Please sign in again." };

  const orderId = String(formData.get("orderId") ?? "");
  const orderItemId = String(formData.get("orderItemId") ?? "") || null;
  const reason = String(formData.get("reason") ?? "").trim();

  if (!orderId) return { error: "Unknown order." };
  if (reason.length < 10) return { error: "Tell us a little more about the problem." };

  const supabase = await createClient();
  const { error } = await supabase.from("returns").insert({
    order_id: orderId, order_item_id: orderItemId, user_id: userId, reason,
  });

  if (error) return { error: "Could not raise that request." };

  revalidatePath("/account/orders");
  return { message: "Return request raised. Our team will be in touch." };
}

// --- reorder ----------------------------------------------------------------

/**
 * Puts every still-purchasable line from a past order back in the cart,
 * then sends the customer to it (section 8.4, "One-click reorder").
 */
export async function reorder(formData: FormData): Promise<void> {
  if (!isSupabaseConfigured) redirect("/account/orders?error=unconfigured");

  const orderId = String(formData.get("orderId") ?? "");
  if (!orderId) redirect("/account/orders");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/orders");

  const { data: items } = await supabase
    .from("order_items").select("variant_id, quantity").eq("order_id", orderId);

  if (!items || items.length === 0) redirect("/account/orders?error=empty");

  // Find or create the signed-in customer's cart.
  let cartId: string | null = null;
  const { data: existingCart } = await supabase
    .from("carts").select("id").eq("user_id", user.id).maybeSingle();
  if (existingCart) cartId = existingCart.id;
  else {
    const { data: created } = await supabase
      .from("carts").insert({ user_id: user.id }).select("id").maybeSingle();
    cartId = created?.id ?? null;
  }
  if (!cartId) redirect("/account/orders?error=cart");

  for (const item of items) {
    if (!item.variant_id) continue;

    // Price is read from the catalogue, never carried over from the old order.
    const { data: variant } = await supabase
      .from("product_variants").select("price, stock_quantity").eq("id", item.variant_id).maybeSingle();
    if (!variant || variant.stock_quantity < 1) continue;

    const quantity = Math.min(item.quantity, variant.stock_quantity);
    const { data: line } = await supabase
      .from("cart_items").select("id, quantity")
      .eq("cart_id", cartId).eq("variant_id", item.variant_id).maybeSingle();

    if (line) {
      await supabase.from("cart_items")
        .update({ quantity: Math.min(line.quantity + quantity, variant.stock_quantity) })
        .eq("id", line.id);
    } else {
      await supabase.from("cart_items").insert({
        cart_id: cartId, variant_id: item.variant_id, quantity, unit_price: variant.price,
      });
    }
  }

  revalidatePath("/cart");
  redirect("/cart");
}
