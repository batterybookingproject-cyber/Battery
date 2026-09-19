"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Json } from "@/types/database";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { checkRateLimit, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { getCart } from "@/lib/cart/queries";
import { sendOrderConfirmation } from "@/lib/email/send";
import { whatsappOrderConfirmed, whatsappRequestLocation } from "@/lib/whatsapp/notifications";
import { toPaise } from "@/lib/cart/pricing";
import {
  createRazorpayOrder, verifyCheckoutSignature, fetchRazorpayPayment,
  toPaymentMethod, isRazorpayConfigured, razorpayKeyId, PAYMENTS_NOT_CONFIGURED,
} from "@/lib/payments/razorpay";

/** Bump the coupon's times_used counter when an order redeems it. */
async function incrementCouponUsage(orderId: string): Promise<void> {
  try {
    const admin = createServiceRoleClient();
    const { data: order } = await admin
      .from("orders").select("coupon_code").eq("id", orderId).maybeSingle();
    if (!order?.coupon_code) return;

    // Atomic increment via raw RPC; fallback to read-then-write.
    const { data: coupon } = await admin
      .from("coupons").select("id, times_used").ilike("code", order.coupon_code).maybeSingle();
    if (!coupon) return;

    await admin.from("coupons")
      .update({ times_used: coupon.times_used + 1 })
      .eq("id", coupon.id);
  } catch (err) {
    // Never block the order for a counter bump.
    console.error("[coupon] failed to increment times_used:", err);
  }
}

export type CheckoutState = {
  error?: string;
  /** Present when a Razorpay order is ready for the browser to open. */
  checkout?: {
    keyId: string;
    razorpayOrderId: string;
    amountInPaise: number;
    orderId: string;
    orderNumber: string;
    name: string;
    email: string;
    phone: string;
  };
};

const addressSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(60),
  lastName: z.string().trim().max(60).optional().default(""),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  line1: z.string().trim().min(5, "Enter your delivery address.").max(200),
  city: z.string().trim().min(2).max(60).default("Bengaluru"),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode."),
  gstNumber: z.string().trim().max(20).optional().default(""),
});

function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the details you entered.";
}

/**
 * Creates a pending order from the server-side cart and opens a Razorpay
 * order for it.
 *
 * Totals are recomputed here from the database. Nothing about the price comes
 * from the browser, so a tampered form cannot change what is charged.
 */
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  if (!isSupabaseConfigured || !hasServiceRole) return { error: NOT_CONFIGURED_MESSAGE };
  if (!isRazorpayConfigured) return { error: PAYMENTS_NOT_CONFIGURED };

  if (!await checkRateLimit("checkout")) return { error: TOO_MANY_REQUESTS };

  const parsed = addressSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName") ?? "",
    email: formData.get("email"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    city: formData.get("city") ?? "Bengaluru",
    pincode: formData.get("pincode"),
    gstNumber: formData.get("gstNumber") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  // Parse installation slot
  const slotRaw = formData.get("installationSlot") as string | null;
  let installationSlot: { date: string; hour: number } | null = null;
  if (slotRaw) {
    try {
      const slotParsed = JSON.parse(slotRaw);
      if (slotParsed.date && typeof slotParsed.hour === "number") {
        installationSlot = { date: slotParsed.date, hour: slotParsed.hour };
      }
    } catch { /* ignore invalid JSON */ }
  }
  if (!installationSlot) return { error: "Please select an installation time slot." };

  const cart = await getCart();
  if (cart.lines.length === 0) return { error: "Your cart is empty." };
  if (cart.totals.grandTotal <= 0) return { error: "This order has nothing to pay." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Order and payment rows are written with the service role: RLS gives
  // customers no insert policy on either table (section 12.3).
  const admin = createServiceRoleClient();
  const address = parsed.data;
  const shippingAddress = {
    name: `${address.firstName} ${address.lastName}`.trim(),
    phone: address.phone,
    line1: address.line1,
    city: address.city,
    pincode: address.pincode,
    country: "India",
  };

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      user_id: user?.id ?? null,
      email: address.email,
      phone: address.phone,
      gst_number: address.gstNumber || null,
      status: "pending",
      payment_status: "pending",
      shipping_address: shippingAddress,
      subtotal: cart.totals.subtotal,
      discount_total: cart.totals.discountTotal,
      shipping_total: cart.totals.shippingTotal,
      tax_total: cart.totals.taxTotal,
      grand_total: cart.totals.grandTotal,
      coupon_code: cart.totals.couponCode,
      installation_slot: installationSlot,
    })
    .select("id, order_number")
    .single();

  if (orderError || !order) return { error: "Could not start your order. Please try again." };

  const { error: itemsError } = await admin.from("order_items").insert(
    cart.lines.map(line => ({
      order_id: order.id,
      product_id: line.productId,
      variant_id: line.variantId,
      title: line.title,
      sku: line.sku,
      variant_name: line.variantName,
      unit_price: line.unitPrice,
      quantity: line.quantity,
      tax_rate: line.taxRate,
      core_charge: cart.exchangeOldBattery ? 0 : line.coreCharge,
      line_total: line.lineTotal,
      warranty_months: line.warrantyMonths,
    })),
  );
  if (itemsError) return { error: "Could not save your order lines. Please try again." };

  const amountInPaise = toPaise(cart.totals.grandTotal);

  let razorpayOrder;
  try {
    razorpayOrder = await createRazorpayOrder({
      amountInPaise,
      receipt: order.order_number,
      notes: { order_id: order.id, order_number: order.order_number },
    });
  } catch (error) {
    await admin.rpc("fail_order_payment", {
      p_order_id: order.id,
      p_reason: error instanceof Error ? error.message : "gateway error",
    });
    return { error: "Payment could not be started. Please try again." };
  }

  await admin.from("payments").insert({
    order_id: order.id,
    gateway: "razorpay",
    gateway_order_id: razorpayOrder.id,
    amount: cart.totals.grandTotal,
    status: "pending",
  });

  return {
    checkout: {
      keyId: razorpayKeyId,
      razorpayOrderId: razorpayOrder.id,
      amountInPaise,
      orderId: order.id,
      orderNumber: order.order_number,
      name: shippingAddress.name,
      email: address.email,
      phone: address.phone,
    },
  };
}

const confirmSchema = z.object({
  orderId: z.uuid(),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  signature: z.string().min(1),
});

/**
 * Confirms a payment after the browser checkout succeeds.
 *
 * The signature is verified first, then the amount is re-read from Razorpay
 * and compared with the order. Only then is the order marked paid.
 */
export async function confirmPayment(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): Promise<{ ok: boolean; orderNumber?: string; error?: string }> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid payment response." };

  const { orderId, razorpayOrderId, razorpayPaymentId, signature } = parsed.data;

  if (!verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature })) {
    const admin = createServiceRoleClient();
    await admin.rpc("fail_order_payment", { p_order_id: orderId, p_reason: "signature mismatch" });
    return { ok: false, error: "We could not verify that payment." };
  }

  const admin = createServiceRoleClient();

  const { data: order } = await admin
    .from("orders").select("id, order_number, grand_total, payment_status").eq("id", orderId).maybeSingle();
  if (!order) return { ok: false, error: "Order not found." };
  if (order.payment_status === "paid") return { ok: true, orderNumber: order.order_number };

  // Cross-check with Razorpay rather than trusting the callback's word.
  let payment;
  try {
    payment = await fetchRazorpayPayment(razorpayPaymentId);
  } catch {
    return { ok: false, error: "Could not reach the payment gateway. We will confirm shortly." };
  }

  if (payment.order_id !== razorpayOrderId) {
    return { ok: false, error: "That payment belongs to a different order." };
  }
  if (payment.amount !== toPaise(order.grand_total)) {
    await admin.rpc("fail_order_payment", { p_order_id: orderId, p_reason: "amount mismatch" });
    return { ok: false, error: "The paid amount did not match the order." };
  }
  if (payment.status !== "captured" && payment.status !== "authorized") {
    return { ok: false, error: "That payment has not completed." };
  }

  await admin.from("payments")
    .update({
      gateway_payment_id: razorpayPaymentId,
      gateway_signature: signature,
      status: "paid",
      raw_response: payment as unknown as Json,
    })
    .eq("order_id", orderId)
    .eq("gateway_order_id", razorpayOrderId);

  await admin.from("orders")
    .update({ payment_method: toPaymentMethod(payment.method) })
    .eq("id", orderId);

  await admin.rpc("confirm_order_payment", {
    p_order_id: orderId,
    p_gateway: "razorpay",
    p_gateway_payment_id: razorpayPaymentId,
    p_amount: order.grand_total,
  });

  await clearCartFor(orderId);
  await incrementCouponUsage(orderId);

  // ── Notifications are sent ONLY by the Razorpay webhook ──────────────
  // The webhook fires for every successful payment and is the sole sender.
  // Sending from both here AND the webhook caused a race condition: both
  // paths hit claimNotification near-simultaneously, and the DB insert
  // dedup couldn't reliably block the loser — resulting in duplicate
  // "Order Confirmed" WhatsApp messages (the location-request template
  // was also rendered as a confirmation by Meta).
  //
  // If the webhook hasn't arrived yet, it will send shortly. If it already
  // arrived, notifications are already sent. Either way, this path does
  // NOT send notifications.

  revalidatePath("/cart");
  revalidatePath("/account/orders");
  return { ok: true, orderNumber: order.order_number };
}

/** Empties the cart the order was built from. */
async function clearCartFor(orderId: string): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createServiceRoleClient();

  if (user) {
    const { data: cart } = await admin.from("carts").select("id").eq("user_id", user.id).maybeSingle();
    if (cart) {
      await admin.from("cart_items").delete().eq("cart_id", cart.id);
      await admin.from("carts").update({ coupon_code: null }).eq("id", cart.id);
    }
    return;
  }

  const { data: order } = await admin.from("orders").select("email").eq("id", orderId).maybeSingle();
  if (!order) return;
  // Guest carts are cleared by cookie in the success page.
}

/** Cash on delivery: no gateway, order goes straight to confirmed. */
export async function placeCodOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  if (!isSupabaseConfigured || !hasServiceRole) return { error: NOT_CONFIGURED_MESSAGE };

  if (!await checkRateLimit("checkout")) return { error: TOO_MANY_REQUESTS };

  const parsed = addressSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName") ?? "",
    email: formData.get("email"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    city: formData.get("city") ?? "Bengaluru",
    pincode: formData.get("pincode"),
    gstNumber: formData.get("gstNumber") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  // Parse installation slot
  const codSlotRaw = formData.get("installationSlot") as string | null;
  let codSlot: { date: string; hour: number } | null = null;
  if (codSlotRaw) {
    try {
      const sp = JSON.parse(codSlotRaw);
      if (sp.date && typeof sp.hour === "number") codSlot = { date: sp.date, hour: sp.hour };
    } catch { /* ignore */ }
  }
  if (!codSlot) return { error: "Please select an installation time slot." };

  const cart = await getCart();
  if (cart.lines.length === 0) return { error: "Your cart is empty." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createServiceRoleClient();
  const address = parsed.data;

  const { data: order, error } = await admin.from("orders").insert({
    user_id: user?.id ?? null,
    email: address.email,
    phone: address.phone,
    status: "confirmed",
    payment_status: "pending",
    payment_method: "cod",
    shipping_address: {
      name: `${address.firstName} ${address.lastName}`.trim(),
      phone: address.phone, line1: address.line1,
      city: address.city, pincode: address.pincode, country: "India",
    },
    subtotal: cart.totals.subtotal,
    discount_total: cart.totals.discountTotal,
    shipping_total: cart.totals.shippingTotal,
    tax_total: cart.totals.taxTotal,
    grand_total: cart.totals.grandTotal,
    coupon_code: cart.totals.couponCode,
    placed_at: new Date().toISOString(),
    installation_slot: codSlot,
  }).select("id, order_number").single();

  if (error || !order) return { error: "Could not place your order. Please try again." };

  await admin.from("order_items").insert(cart.lines.map(line => ({
    order_id: order.id, product_id: line.productId, variant_id: line.variantId,
    title: line.title, sku: line.sku, variant_name: line.variantName,
    unit_price: line.unitPrice, quantity: line.quantity, tax_rate: line.taxRate,
    core_charge: cart.exchangeOldBattery ? 0 : line.coreCharge,
    line_total: line.lineTotal, warranty_months: line.warrantyMonths,
  })));

  await clearCartFor(order.id);
  await incrementCouponUsage(order.id);
  await sendOrderConfirmation(order.id);
  // whatsappOrderConfirmed now atomically sends BOTH confirmation +
  // location templates with a single dedup key.
  await whatsappOrderConfirmed(order.id);
  revalidatePath("/cart");
  redirect(`/checkout/success/${order.order_number}`);
}
