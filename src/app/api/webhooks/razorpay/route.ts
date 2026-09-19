import { NextResponse, type NextRequest } from "next/server";
import type { Json } from "@/types/database";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { verifyWebhookSignature, isWebhookConfigured, toPaymentMethod } from "@/lib/payments/razorpay";
import { sendOrderConfirmation, sendPaymentFailed } from "@/lib/email/send";
import { whatsappPaymentFailed } from "@/lib/whatsapp/notifications";
import { sendTemplate } from "@/lib/whatsapp/client";
import type { TemplateComponent } from "@/lib/whatsapp/client";
import { siteName } from "@/lib/site";
import { logSecurityEvent } from "@/lib/security/log";

/**
 * Razorpay webhook (documentation section 13.1).
 *
 * This is the authoritative confirmation path. The browser callback in
 * confirmPayment is a convenience so the customer sees a receipt straight
 * away; if they close the tab mid-payment, this still lands.
 *
 * Both paths funnel into confirm_order_payment, which is safe to call twice.
 */

export const runtime = "nodejs";       // needs node:crypto for the HMAC
export const dynamic = "force-dynamic";

type RazorpayWebhook = {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        amount: number;
        status: string;
        method?: string;
        error_description?: string;
        notes?: Record<string, string>;
      };
    };
  };
};

// ─── Helpers for WhatsApp templates ─────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatSlot(slot: { date: string; hour: number } | null | undefined): string {
  if (!slot) return "TBD";
  const d = new Date(slot.date);
  const dateStr = d.toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
  const h = slot.hour % 12 || 12;
  const ampm = slot.hour < 12 ? "AM" : "PM";
  const endHour = (slot.hour + 1) % 12 || 12;
  const endAmpm = (slot.hour + 1) < 12 ? "AM" : "PM";
  return `${dateStr}, ${h}:00 ${ampm} – ${endHour}:00 ${endAmpm}`;
}

/**
 * Send exactly 1 confirmation + 1 location template directly.
 * No wrapper functions, no claimNotification — the webhook's own
 * event_id dedup is the only guard needed.
 */
async function sendWhatsAppConfirmationAndLocation(orderId: string): Promise<void> {
  const admin = createServiceRoleClient();
  const { data } = await admin
    .from("orders")
    .select(`
      id, order_number, phone, grand_total, installation_slot,
      shipping_address, order_items ( title, quantity )
    `)
    .eq("id", orderId)
    .maybeSingle();

  if (!data || !data.phone) return;

  const addr = (data.shipping_address ?? {}) as Record<string, string>;
  const customerName = addr.name || "Customer";
  const phone = data.phone;
  const slotStr = formatSlot(data.installation_slot as { date: string; hour: number } | null);
  const items = (data.order_items ?? [])
    .map((i: { title: string; quantity: number }) => `${i.title} × ${i.quantity}`)
    .join(", ");
  const total = formatCurrency(Number(data.grand_total));

  // ── Message 1: order_confirmed template ───────────────────────────
  console.log(`[webhook] sending order_confirmed to ${phone} for ${data.order_number}`);
  const confirmComponents: TemplateComponent[] = [
    {
      type: "body",
      parameters: [
        { type: "text", text: customerName },
        { type: "text", text: siteName },
        { type: "text", text: data.order_number },
        { type: "text", text: total },
        { type: "text", text: items },
        { type: "text", text: slotStr },
      ],
    },
  ];
  await sendTemplate(phone, "order_confirmed", "en", confirmComponents);

  // ── Wait 2 seconds ────────────────────────────────────────────────
  await new Promise(r => setTimeout(r, 2000));

  // ── Message 2: share_location template ────────────────────────────
  console.log(`[webhook] sending share_location to ${phone} for ${data.order_number}`);
  const locationComponents: TemplateComponent[] = [
    {
      type: "body",
      parameters: [
        { type: "text", text: customerName },
        { type: "text", text: slotStr },
      ],
    },
  ];
  await sendTemplate(phone, "share_location", "en", locationComponents);

  console.log(`[webhook] both WhatsApp messages sent for ${data.order_number}`);
}

// ─── Webhook handler ────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured || !hasServiceRole || !isWebhookConfigured) {
      return NextResponse.json({ ok: true, skipped: "not configured" });
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!verifyWebhookSignature(rawBody, signature)) {
      await logSecurityEvent("webhook.invalid_signature", {
        provider: "razorpay",
        hasSignature: !!signature,
      });
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }

    let event: RazorpayWebhook;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "invalid payload" }, { status: 400 });
    }

    const admin = createServiceRoleClient();
    const payment = event.payload?.payment?.entity;

    const eventId = request.headers.get("x-razorpay-event-id") ?? payment?.id ?? "";
    if (!eventId) return NextResponse.json({ error: "missing event id" }, { status: 400 });

    // ── Dedup: if we've already processed this exact event, skip ────
    const { error: seenError } = await admin.from("webhook_events").insert({
      provider: "razorpay",
      event_id: eventId,
      event_type: event.event,
      payload: event as unknown as Json,
    });

    if (seenError && seenError.code === "23505") {
      console.log(`[webhook] duplicate event ${eventId}, skipping`);
      return NextResponse.json({ ok: true, duplicate: true });
    }

    if (!payment) return NextResponse.json({ ok: true, ignored: event.event });

    const { data: paymentRow } = await admin
      .from("payments")
      .select("id, order_id, amount")
      .eq("gateway", "razorpay")
      .eq("gateway_order_id", payment.order_id)
      .maybeSingle();

    const orderId = paymentRow?.order_id ?? payment.notes?.order_id;
    if (!orderId) return NextResponse.json({ ok: true, ignored: "unknown order" });

    if (event.event === "payment.captured" || event.event === "order.paid") {
      const { data: order } = await admin
        .from("orders").select("grand_total, payment_status").eq("id", orderId).maybeSingle();

      if (order && payment.amount !== Math.round(order.grand_total * 100)) {
        await admin.rpc("fail_order_payment", {
          p_order_id: orderId,
          p_reason: `webhook amount mismatch: ${payment.amount} vs ${Math.round(order.grand_total * 100)}`,
        });
        return NextResponse.json({ ok: true, mismatch: true });
      }

      await admin.from("payments").update({
        gateway_payment_id: payment.id,
        status: "paid",
        raw_response: payment as unknown as Json,
      }).eq("gateway", "razorpay").eq("gateway_order_id", payment.order_id);

      await admin.from("orders")
        .update({ payment_method: toPaymentMethod(payment.method) })
        .eq("id", orderId);

      await admin.rpc("confirm_order_payment", {
        p_order_id: orderId,
        p_gateway: "razorpay",
        p_gateway_payment_id: payment.id,
        p_amount: order?.grand_total ?? payment.amount / 100,
      });

      // ── Notifications: ONLY on payment.captured ──────────────────
      // Razorpay fires both payment.captured and order.paid.
      // We send notifications ONLY for payment.captured.
      if (event.event === "payment.captured") {
        console.log(`[webhook] payment.captured for order ${orderId} — sending notifications`);

        // Email
        try { await sendOrderConfirmation(orderId); } catch (e) { console.error("[webhook] email failed:", e); }

        // WhatsApp: 1 confirmation + 1 location (direct template calls)
        try { await sendWhatsAppConfirmationAndLocation(orderId); } catch (e) { console.error("[webhook] whatsapp failed:", e); }

        // Coupon usage
        const { data: confirmedOrder } = await admin
          .from("orders").select("coupon_code").eq("id", orderId).maybeSingle();
        if (confirmedOrder?.coupon_code) {
          const { data: cpn } = await admin
            .from("coupons").select("id, times_used").ilike("code", confirmedOrder.coupon_code).maybeSingle();
          if (cpn) await admin.from("coupons").update({ times_used: cpn.times_used + 1 }).eq("id", cpn.id);
        }
      }

      return NextResponse.json({ ok: true, confirmed: true });
    }

    if (event.event === "payment.failed") {
      await admin.from("payments").update({
        gateway_payment_id: payment.id,
        status: "failed",
        raw_response: payment as unknown as Json,
      }).eq("gateway", "razorpay").eq("gateway_order_id", payment.order_id);

      await admin.rpc("fail_order_payment", {
        p_order_id: orderId,
        p_reason: payment.error_description ?? "payment failed",
      });
      try { await sendPaymentFailed(orderId); } catch (e) { console.error("[webhook] email failed:", e); }
      try { await whatsappPaymentFailed(orderId); } catch (e) { console.error("[webhook] whatsapp failed:", e); }
      return NextResponse.json({ ok: true, failed: true });
    }

    return NextResponse.json({ ok: true, ignored: event.event });
  } catch (err) {
    console.error("[razorpay webhook] Unhandled error:", err);
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
