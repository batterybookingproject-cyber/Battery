"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export type DetailState = { error?: string; message?: string };

/**
 * Product page actions (documentation section 8.2): reviews, back-in-stock
 * subscriptions and the pincode serviceability check.
 */

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Pick a rating.").max(5),
  title: z.string().trim().max(120).optional().default(""),
  body: z.string().trim().min(10, "Tell us a little more.").max(2000),
});

/**
 * Submits a review. It lands as `pending` for moderation, and the
 * verified-purchase badge is decided here from a delivered order — never from
 * anything the browser sends.
 */
export async function submitReview(_prev: DetailState, formData: FormData): Promise<DetailState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const slug = String(formData.get("slug") ?? "");
  const parsed = reviewSchema.safeParse({
    rating: formData.get("rating"),
    title: formData.get("title") ?? "",
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your review." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to leave a review." };

  const { data: product } = await supabase
    .from("products").select("id").eq("slug", slug).maybeSingle();
  if (!product) return { error: "That product is no longer available." };

  // Verified only if there is a delivered order containing it.
  const { data: purchased } = await supabase
    .from("order_items")
    .select("order_id, orders!inner ( status )")
    .eq("product_id", product.id)
    .eq("orders.status", "delivered")
    .limit(1);

  const verified = (purchased ?? []).length > 0;

  const { error } = await supabase.from("reviews").insert({
    product_id: product.id,
    user_id: user.id,
    order_id: verified ? (purchased![0] as { order_id: string }).order_id : null,
    rating: parsed.data.rating,
    title: parsed.data.title || null,
    body: parsed.data.body,
    is_verified_purchase: verified,
    status: "pending",
  });

  if (error) {
    // A unique index allows one review per customer per product.
    return { error: "You have already reviewed this battery." };
  }

  revalidatePath(`/products/${slug}`);
  return { message: "Thanks — your review will appear once it has been checked." };
}

const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

/** Subscribes an address to the back-in-stock notification for a variant. */
export async function notifyWhenBackInStock(_prev: DetailState, formData: FormData): Promise<DetailState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const variantId = String(formData.get("variantId") ?? "");
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!variantId) return { error: "Pick a variant first." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase.from("stock_notifications").insert({
    variant_id: variantId, email: parsed.data, user_id: user?.id ?? null,
  });

  // Duplicate means they are already on the list, which is not a failure.
  if (error && error.code !== "23505") {
    return { error: "Could not sign you up just now." };
  }

  return { message: "We will email you the moment it is back." };
}

export type PincodeState = {
  error?: string;
  result?: {
    serviceable: boolean;
    estimate: string;
    charge: string;
    zone: string;
    area?: string;
    city?: string;
  };
};

const pincodeSchema = z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode.");

/**
 * Pincode serviceability (section 13.2).
 *
 * Checks the dedicated `serviceable_pincodes` table first. If the pincode is
 * found and active there, delivery is confirmed with the area name and
 * estimate. Falls back to the shipping_zones pincodes array for backward
 * compatibility when the new table has no match.
 */
export async function checkPincode(_prev: PincodeState, formData: FormData): Promise<PincodeState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = pincodeSchema.safeParse(formData.get("pincode"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid pincode." };
  const pincode = parsed.data;

  const supabase = await createClient();

  type PinRow = {
    pincode: string;
    area_name: string | null;
    city: string | null;
    state: string | null;
    is_active: boolean;
    delivery_estimate: string | null;
  };

  // 1. Check the dedicated serviceable_pincodes table.
  const { data: pin } = await supabase
    .from("serviceable_pincodes")
    .select("pincode, area_name, city, state, is_active, delivery_estimate")
    .eq("pincode", pincode)
    .maybeSingle() as unknown as { data: PinRow | null };

  if (pin) {
    if (!pin.is_active) {
      return {
        result: {
          serviceable: false, estimate: "", charge: "",
          zone: "", area: pin.area_name ?? undefined, city: pin.city ?? undefined,
        },
      };
    }

    // Resolve shipping zone for charge info.
    const zoneInfo = await resolveZone(supabase, pincode);

    return {
      result: {
        serviceable: true,
        zone: zoneInfo.zone,
        area: pin.area_name ?? undefined,
        city: pin.city ?? undefined,
        estimate: pin.delivery_estimate ?? zoneInfo.estimate,
        charge: zoneInfo.charge,
      },
    };
  }

  // 2. Fallback: check shipping_zones pincodes array.
  const zoneInfo = await resolveZone(supabase, pincode);
  if (zoneInfo.found) {
    return {
      result: {
        serviceable: true,
        zone: zoneInfo.zone,
        estimate: zoneInfo.estimate,
        charge: zoneInfo.charge,
      },
    };
  }

  // 3. Not deliverable.
  return { result: { serviceable: false, estimate: "", charge: "", zone: "" } };
}

/** Resolve a shipping zone and its active rate for a pincode. */
async function resolveZone(
  supabase: Awaited<ReturnType<typeof createClient>>,
  pincode: string,
) {
  const { data: zones } = await supabase
    .from("shipping_zones")
    .select("name, pincodes, shipping_rates ( name, amount, free_above_value, delivery_estimate, is_active )")
    .eq("is_active", true)
    .order("sort_order");

  type Zone = {
    name: string; pincodes: string[];
    shipping_rates: { name: string; amount: number; free_above_value: number | null; delivery_estimate: string | null; is_active: boolean }[];
  };
  const list = (zones ?? []) as unknown as Zone[];

  const explicit = list.find(z => z.pincodes.includes(pincode));
  const fallback = list.find(z => z.pincodes.length === 0);
  const zone = explicit ?? fallback;

  if (!zone) {
    return { found: false, zone: "", estimate: "", charge: "Calculated at checkout" };
  }

  const rate = zone.shipping_rates.find(r => r.is_active) ?? zone.shipping_rates[0];
  const charge = !rate ? "Calculated at checkout"
    : rate.amount > 0 ? `₹${rate.amount} delivery`
    : "Free delivery";

  return {
    found: !!explicit || !!fallback,
    zone: zone.name,
    estimate: rate?.delivery_estimate ?? "Delivery estimate confirmed at checkout",
    charge: rate?.free_above_value
      ? `${charge}, free above ₹${rate.free_above_value}`
      : charge,
  };
}

