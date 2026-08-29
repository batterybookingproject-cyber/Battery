"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES, ORDER_ROLES, ADMIN_ROLES, type UserRole } from "@/lib/auth/roles";
import { recordAudit } from "./audit";
import { sendOrderShipped, sendOrderDelivered, sendOrderCancelled, sendBackInStock } from "@/lib/email/send";
import { whatsappBookingSlotReminder, whatsappRequestLocation } from "@/lib/whatsapp/notifications";

export type AdminState = { error?: string; message?: string };

/**
 * Admin mutations.
 *
 * These use the ordinary cookie client so RLS is the real gate — a role that
 * the policies reject cannot write regardless of what this code does. The role
 * check here is for a clear error message rather than for security.
 *
 * Every successful mutation writes an audit row (section 9).
 */
async function requireRole(allowed: UserRole[]): Promise<{ id: string } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };
  const role = user.profile?.role;
  if (!role || !allowed.includes(role)) return { error: "Your role cannot perform that action." };
  return { id: user.id };
}

const orderStatus = z.enum(["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"]);

export async function updateOrderStatus(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(ORDER_ROLES);
  if ("error" in actor) return actor;

  const orderId = String(formData.get("orderId") ?? "");
  const parsed = orderStatus.safeParse(formData.get("status"));
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!orderId || !parsed.success) return { error: "Pick a valid status." };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("orders").select("status, order_number").eq("id", orderId).maybeSingle();
  if (!before) return { error: "Order not found." };

  const { error } = await supabase
    .from("orders").update({ status: parsed.data, internal_note: note ?? undefined }).eq("id", orderId);
  if (error) return { error: "Could not update that order." };

  await recordAudit({
    actorId: actor.id,
    action: "order.status_changed",
    entityType: "order",
    entityId: orderId,
    oldValue: { status: before.status },
    newValue: { status: parsed.data, note },
  });

  // Tell the customer when the milestone is one they care about.
  if (parsed.data === "delivered") await sendOrderDelivered(orderId);
  if (parsed.data === "cancelled") await sendOrderCancelled(orderId, note);


  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${before.order_number}`);
  return { message: `Order moved to ${parsed.data}.` };
}

/**
 * Marks the order as out for delivery.
 *
 * BatteryBooking delivers and installs with its own people, so there is no courier,
 * AWB or tracking link to capture. A shipment row is still written because it
 * is the record of when the order left, and because dropping it would take the
 * "on its way" email with it — updateOrderStatus only notifies on delivered
 * and cancelled.
 */
const OWN_DELIVERY = "BatteryBooking delivery & installation";

export async function markOutForDelivery(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(ORDER_ROLES);
  if ("error" in actor) return actor;

  const orderId = String(formData.get("orderId") ?? "");
  if (!orderId) return { error: "Order not found." };

  const supabase = await createClient();
  const { error } = await supabase.from("shipments").insert({
    order_id: orderId,
    courier_name: OWN_DELIVERY,
    shipped_at: new Date().toISOString(),
  });
  if (error) return { error: "Could not record that dispatch." };

  // Recording dispatch also moves the order on, so staff do not have to do both.
  await supabase.from("orders").update({ status: "shipped" }).eq("id", orderId);

  await recordAudit({
    actorId: actor.id, action: "order.shipped", entityType: "order", entityId: orderId,
    newValue: { delivery: OWN_DELIVERY },
  });

  await sendOrderShipped(orderId, OWN_DELIVERY, null, null);

  // WhatsApp: send booked time slot reminder + ask for vehicle location
  await whatsappBookingSlotReminder(orderId);
  await whatsappRequestLocation(orderId);

  revalidatePath("/admin/orders");
  return { message: "Marked out for delivery." };
}

export async function setProductStatus(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(CATALOGUE_ROLES);
  if ("error" in actor) return actor;

  const productId = String(formData.get("productId") ?? "");
  const parsed = z.enum(["draft", "active", "archived"]).safeParse(formData.get("status"));
  if (!productId || !parsed.success) return { error: "Pick a valid status." };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("products").select("status, title").eq("id", productId).maybeSingle();
  if (!before) return { error: "Product not found." };

  const { error } = await supabase.from("products")
    .update({ status: parsed.data, published_at: parsed.data === "active" ? new Date().toISOString() : null })
    .eq("id", productId);
  if (error) return { error: "Could not update that product." };

  await recordAudit({
    actorId: actor.id, action: "product.status_changed", entityType: "product", entityId: productId,
    oldValue: { status: before.status }, newValue: { status: parsed.data },
  });

  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { message: `${before.title} is now ${parsed.data}.` };
}

/**
 * Manual stock correction. Writes the movement row as well as the new level,
 * so inventory always explains itself (section 9).
 */
export async function adjustStock(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(CATALOGUE_ROLES);
  if ("error" in actor) return actor;

  const variantId = String(formData.get("variantId") ?? "");
  const delta = Number(formData.get("delta"));
  const reason = z.enum(["purchase", "adjustment", "return", "damage", "initial"])
    .safeParse(formData.get("reason") || "adjustment");
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!variantId || !Number.isFinite(delta) || delta === 0) {
    return { error: "Enter a non-zero quantity." };
  }
  if (!reason.success) return { error: "Pick a reason for the adjustment." };

  const supabase = await createClient();
  const { data: variant } = await supabase
    .from("product_variants").select("stock_quantity, sku").eq("id", variantId).maybeSingle();
  if (!variant) return { error: "Product variant not found." };

  const next = Math.max(0, variant.stock_quantity + delta);

  const { error } = await supabase.from("product_variants")
    .update({ stock_quantity: next }).eq("id", variantId);
  if (error) return { error: "Could not update stock." };

  await supabase.from("inventory_movements").insert({
    variant_id: variantId, change_qty: delta, reason: reason.data, note, created_by: actor.id,
  });

  await recordAudit({
    actorId: actor.id, action: "inventory.adjusted", entityType: "product_variant", entityId: variantId,
    oldValue: { stock: variant.stock_quantity }, newValue: { stock: next, delta, reason: reason.data, note },
  });

  // Coming back from zero is what people are waiting to hear about.
  if (variant.stock_quantity === 0 && next > 0) await sendBackInStock(variantId);

  revalidatePath("/admin/inventory");
  return { message: `${variant.sku}: ${variant.stock_quantity} → ${next}.` };
}

export async function setReviewStatus(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(["support", "manager", "super_admin"]);
  if ("error" in actor) return actor;

  const reviewId = String(formData.get("reviewId") ?? "");
  const parsed = z.enum(["pending", "approved", "rejected"]).safeParse(formData.get("status"));
  if (!reviewId || !parsed.success) return { error: "Pick a valid status." };

  const supabase = await createClient();
  const { error } = await supabase.from("reviews").update({ status: parsed.data }).eq("id", reviewId);
  if (error) return { error: "Could not moderate that review." };

  await recordAudit({
    actorId: actor.id, action: "review.moderated", entityType: "review", entityId: reviewId,
    newValue: { status: parsed.data },
  });

  revalidatePath("/admin/reviews");
  return { message: `Review ${parsed.data}.` };
}

export async function setEnquiryStatus(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(["support", "manager", "super_admin"]);
  if ("error" in actor) return actor;

  const enquiryId = String(formData.get("enquiryId") ?? "");
  const parsed = z.enum(["new", "in_progress", "handled", "closed"]).safeParse(formData.get("status"));
  if (!enquiryId || !parsed.success) return { error: "Pick a valid status." };

  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").update({ status: parsed.data }).eq("id", enquiryId);
  if (error) return { error: "Could not update that enquiry." };

  await recordAudit({
    actorId: actor.id, action: "enquiry.updated", entityType: "enquiry", entityId: enquiryId,
    newValue: { status: parsed.data },
  });

  revalidatePath("/admin/enquiries");
  return { message: `Enquiry marked ${parsed.data.replace("_", " ")}.` };
}

// ─── Coupons ─────────────────────────────────────────────────────────────────

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(2, "Code must be at least 2 characters.").max(30),
  type: z.enum(["percentage", "fixed", "free_shipping"]),
  value: z.coerce.number().min(0, "Value must be 0 or more."),
  minOrderValue: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().nullable().optional(),
  usageLimit: z.coerce.number().int().min(0).nullable().optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

/**
 * Create a new coupon from the admin panel.
 * Validates all fields and ensures the coupon code is unique.
 */
export async function createCoupon(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(ADMIN_ROLES);
  if ("error" in actor) return actor;

  const rawMaxDiscount = formData.get("maxDiscount");
  const rawUsageLimit = formData.get("usageLimit");

  const parsed = couponSchema.safeParse({
    code: formData.get("code"),
    type: formData.get("type"),
    value: formData.get("value"),
    minOrderValue: formData.get("minOrderValue") || 0,
    maxDiscount: rawMaxDiscount && String(rawMaxDiscount).trim() !== "" ? Number(rawMaxDiscount) : null,
    usageLimit: rawUsageLimit && String(rawUsageLimit).trim() !== "" ? Number(rawUsageLimit) : null,
    startsAt: formData.get("startsAt") || undefined,
    endsAt: formData.get("endsAt") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };

  // Type-specific validation
  if (parsed.data.type === "percentage" && (parsed.data.value < 0 || parsed.data.value > 100)) {
    return { error: "Percentage must be between 0 and 100." };
  }
  if (parsed.data.type === "free_shipping" && parsed.data.value !== 0) {
    return { error: "Free shipping coupons should have a value of 0." };
  }

  const supabase = await createClient();

  // Check for duplicate code
  const { data: existing } = await supabase
    .from("coupons").select("id").ilike("code", parsed.data.code).maybeSingle();
  if (existing) return { error: `A coupon with code "${parsed.data.code}" already exists.` };

  const { error } = await supabase.from("coupons").insert({
    code: parsed.data.code,
    type: parsed.data.type,
    value: parsed.data.value,
    min_order_value: parsed.data.minOrderValue,
    max_discount: parsed.data.maxDiscount ?? null,
    usage_limit: parsed.data.usageLimit ?? null,
    starts_at: parsed.data.startsAt || null,
    ends_at: parsed.data.endsAt || null,
    is_active: true,
    times_used: 0,
  });
  if (error) return { error: "Could not create that coupon." };

  await recordAudit({
    actorId: actor.id, action: "coupon.created", entityType: "coupon",
    newValue: { code: parsed.data.code, type: parsed.data.type, value: parsed.data.value },
  });

  revalidatePath("/admin/coupons");
  return { message: `Coupon "${parsed.data.code}" created.` };
}

/** Toggle a coupon active/inactive. */
export async function toggleCoupon(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(ADMIN_ROLES);
  if ("error" in actor) return actor;

  const couponId = String(formData.get("couponId") ?? "");
  const activate = formData.get("activate") === "true";
  if (!couponId) return { error: "Coupon not found." };

  const supabase = await createClient();
  const { error } = await supabase.from("coupons").update({ is_active: activate }).eq("id", couponId);
  if (error) return { error: "Could not update that coupon." };

  await recordAudit({
    actorId: actor.id, action: activate ? "coupon.activated" : "coupon.deactivated",
    entityType: "coupon", entityId: couponId,
  });

  revalidatePath("/admin/coupons");
  return { message: activate ? "Coupon activated." : "Coupon deactivated." };
}

/** Permanently remove a coupon. */
export async function deleteCoupon(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const actor = await requireRole(ADMIN_ROLES);
  if ("error" in actor) return actor;

  const couponId = String(formData.get("couponId") ?? "");
  if (!couponId) return { error: "Coupon not found." };

  const supabase = await createClient();
  const { data: coupon } = await supabase.from("coupons").select("code").eq("id", couponId).maybeSingle();
  if (!coupon) return { error: "Coupon not found." };

  const { error } = await supabase.from("coupons").delete().eq("id", couponId);
  if (error) return { error: "Could not delete that coupon." };

  await recordAudit({
    actorId: actor.id, action: "coupon.deleted", entityType: "coupon", entityId: couponId,
    oldValue: { code: coupon.code },
  });

  revalidatePath("/admin/coupons");
  return { message: `Coupon "${coupon.code}" deleted.` };
}
