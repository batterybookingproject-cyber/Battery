import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { siteUrl } from "@/lib/site";
import * as templates from "./templates";
import type { Email, OrderEmailData } from "./templates";

/**
 * Transactional email delivery (documentation section 14).
 *
 * Talks to Resend over its REST API with fetch — no SDK. Every send is
 * recorded in email_log so a missing confirmation can be traced.
 *
 * Sending never throws. An order must not fail because the mail provider is
 * having a bad day; the failure is recorded and logged instead.
 */

const resendKey = process.env.RESEND_API_KEY ?? "";
const fromAddress = process.env.EMAIL_FROM || "BatteryBooking <orders@batterybooking.in>";
const adminAddress = process.env.ADMIN_EMAIL || "";

export const isEmailConfigured = Boolean(resendKey);

type SendResult = { status: "sent" | "failed" | "skipped"; error?: string };

async function record(entry: {
  to: string; template: string; subject: string;
  status: SendResult["status"]; error?: string;
  relatedType?: string; relatedId?: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured || !hasServiceRole) return;
  try {
    const admin = createServiceRoleClient();
    await admin.from("email_log").insert({
      to_email: entry.to,
      template: entry.template,
      subject: entry.subject,
      status: entry.status,
      error: entry.error ?? null,
      related_type: entry.relatedType ?? null,
      related_id: entry.relatedId ?? null,
    });
  } catch (error) {
    console.error("[email] could not write email_log:", error);
  }
}

async function deliver(
  to: string, email: Email, template: string,
  related?: { type: string; id: string | null },
): Promise<SendResult> {
  if (!to) return { status: "skipped", error: "no recipient" };

  if (!isEmailConfigured) {
    // Loud in development, so it is obvious mail is not wired up rather than
    // silently going nowhere.
    console.info(`[email] RESEND_API_KEY not set — would send "${email.subject}" to ${to}`);
    await record({ to, template, subject: email.subject, status: "skipped",
      error: "RESEND_API_KEY not set", relatedType: related?.type, relatedId: related?.id });
    return { status: "skipped" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromAddress, to: [to],
        subject: email.subject, html: email.html, text: email.text,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error(`[email] ${template} to ${to} failed (${response.status}): ${detail}`);
      await record({ to, template, subject: email.subject, status: "failed",
        error: `${response.status}: ${detail.slice(0, 300)}`,
        relatedType: related?.type, relatedId: related?.id });
      return { status: "failed", error: detail };
    }

    await record({ to, template, subject: email.subject, status: "sent",
      relatedType: related?.type, relatedId: related?.id });
    return { status: "sent" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[email] ${template} to ${to} threw:`, message);
    await record({ to, template, subject: email.subject, status: "failed", error: message,
      relatedType: related?.type, relatedId: related?.id });
    return { status: "failed", error: message };
  }
}

/** Loads an order into the shape the templates expect. */
export async function loadOrderEmailData(orderId: string): Promise<
  (OrderEmailData & { customerEmail: string; orderId: string }) | null
> {
  if (!isSupabaseConfigured || !hasServiceRole) return null;

  const admin = createServiceRoleClient();
  const { data } = await admin.from("orders").select(`
      id, order_number, email, subtotal, discount_total, shipping_total, grand_total,
      shipping_address, order_items ( title, quantity, line_total )
    `).eq("id", orderId).maybeSingle();

  if (!data) return null;

  const address = (data.shipping_address ?? {}) as Record<string, string>;
  return {
    orderId: data.id,
    orderNumber: data.order_number,
    customerEmail: data.email,
    customerName: address.name || data.email.split("@")[0],
    lines: (data.order_items ?? []).map(i => ({
      title: i.title, quantity: i.quantity, lineTotal: Number(i.line_total),
    })),
    subtotal: Number(data.subtotal),
    discountTotal: Number(data.discount_total),
    shippingTotal: Number(data.shipping_total),
    grandTotal: Number(data.grand_total),
    address: { line1: address.line1, city: address.city, pincode: address.pincode },
    siteUrl,
  };
}

// --- triggers ---------------------------------------------------------------

/** Order placed: confirmation to the customer, alert to the desk. */
export async function sendOrderConfirmation(orderId: string): Promise<void> {
  const data = await loadOrderEmailData(orderId);
  if (!data) return;

  await deliver(data.customerEmail, templates.orderConfirmation(data),
    "order.confirmation", { type: "order", id: orderId });

  if (adminAddress) {
    await deliver(adminAddress, templates.newOrderAlert({ ...data, customerEmail: data.customerEmail }),
      "order.admin_alert", { type: "order", id: orderId });
  }
}

export async function sendOrderShipped(
  orderId: string, courier: string, awb?: string | null, trackingUrl?: string | null,
): Promise<void> {
  const data = await loadOrderEmailData(orderId);
  if (!data) return;
  await deliver(data.customerEmail,
    templates.orderShipped({ ...data, courier, awb, trackingUrl }),
    "order.shipped", { type: "order", id: orderId });
}

export async function sendOrderDelivered(orderId: string): Promise<void> {
  const data = await loadOrderEmailData(orderId);
  if (!data) return;
  await deliver(data.customerEmail, templates.orderDelivered(data),
    "order.delivered", { type: "order", id: orderId });
}

export async function sendOrderCancelled(orderId: string, reason?: string | null): Promise<void> {
  const data = await loadOrderEmailData(orderId);
  if (!data) return;
  await deliver(data.customerEmail, templates.orderCancelled({ ...data, reason }),
    "order.cancelled", { type: "order", id: orderId });
}

export async function sendPaymentFailed(orderId: string): Promise<void> {
  const data = await loadOrderEmailData(orderId);
  if (!data) return;
  await deliver(data.customerEmail,
    templates.paymentFailed({ orderNumber: data.orderNumber, customerName: data.customerName, siteUrl }),
    "payment.failed", { type: "order", id: orderId });
}

export async function sendEnquiryAlert(enquiry: {
  id: string; name: string; email: string; subject?: string | null; message: string;
}): Promise<void> {
  if (!adminAddress) return;
  await deliver(adminAddress, templates.enquiryAlert({ ...enquiry, siteUrl }),
    "enquiry.alert", { type: "enquiry", id: enquiry.id });
}

/** Daily digest of anything at or below its threshold. */
export async function sendLowStockDigest(): Promise<number> {
  if (!isSupabaseConfigured || !hasServiceRole || !adminAddress) return 0;

  const admin = createServiceRoleClient();
  const { data } = await admin.from("product_variants")
    .select("sku, stock_quantity, low_stock_threshold, products ( title )")
    .order("stock_quantity");

  type Row = { sku: string; stock_quantity: number; low_stock_threshold: number; products: { title: string } | null };
  const items = ((data ?? []) as unknown as Row[])
    .filter(v => v.stock_quantity <= v.low_stock_threshold)
    .map(v => ({ title: v.products?.title ?? v.sku, sku: v.sku, stock: v.stock_quantity }));

  if (items.length === 0) return 0;
  await deliver(adminAddress, templates.lowStockDigest({ items, siteUrl }), "inventory.low_stock");
  return items.length;
}

/** Notifies everyone waiting on a variant, then clears the subscriptions. */
export async function sendBackInStock(variantId: string): Promise<number> {
  if (!isSupabaseConfigured || !hasServiceRole) return 0;

  const admin = createServiceRoleClient();
  const { data: subs } = await admin.from("stock_notifications")
    .select("id, email").eq("variant_id", variantId).is("notified_at", null);
  if (!subs || subs.length === 0) return 0;

  const { data: variant } = await admin.from("product_variants")
    .select("products ( title, slug )").eq("id", variantId).maybeSingle();
  const product = (variant as unknown as { products: { title: string; slug: string } | null } | null)?.products;
  if (!product) return 0;

  for (const sub of subs) {
    await deliver(sub.email, templates.backInStock({
      productTitle: product.title,
      productUrl: `${siteUrl}/products/${product.slug}`,
    }), "product.back_in_stock", { type: "product_variant", id: variantId });
  }

  await admin.from("stock_notifications")
    .update({ notified_at: new Date().toISOString() })
    .in("id", subs.map(s => s.id));

  return subs.length;
}
