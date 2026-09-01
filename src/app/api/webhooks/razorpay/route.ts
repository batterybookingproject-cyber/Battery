import { NextResponse, type NextRequest } from "next/server";
import type { Json } from "@/types/database";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { verifyWebhookSignature, isWebhookConfigured, toPaymentMethod } from "@/lib/payments/razorpay";
import { sendOrderConfirmation, sendPaymentFailed } from "@/lib/email/send";
import { whatsappOrderConfirmed, whatsappPaymentFailed } from "@/lib/whatsapp/notifications";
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

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured || !hasServiceRole || !isWebhookConfigured) {
      // Nothing to record against yet. 200 so Razorpay stops retrying.
      return NextResponse.json({ ok: true, skipped: "not configured" });
    }

    // The signature covers the raw bytes, so read the body as text before
    // parsing it — re-serialising JSON would change the payload.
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

    // Razorpay's own event id, used to make replays a no-op.
    const eventId = request.headers.get("x-razorpay-event-id") ?? payment?.id ?? "";
    if (!eventId) return NextResponse.json({ error: "missing event id" }, { status: 400 });

    const { error: seenError } = await admin.from("webhook_events").insert({
      provider: "razorpay",
      event_id: eventId,
      event_type: event.event,
      payload: event as unknown as Json,
    });

    // Unique violation means we already handled this event.
    if (seenError && seenError.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    if (!payment) return NextResponse.json({ ok: true, ignored: event.event });

    // Match the payment back to our order via the Razorpay order id we stored
    // when checkout began.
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
        .from("orders").select("grand_total").eq("id", orderId).maybeSingle();

      // Refuse to confirm if the captured amount is not what we asked for.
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

      // Non-critical notifications — don't let them crash the webhook
      try { await sendOrderConfirmation(orderId); } catch (e) { console.error("[webhook] email failed:", e); }
      try { await whatsappOrderConfirmed(orderId); } catch (e) { console.error("[webhook] whatsapp failed:", e); }

      // Increment coupon usage if this order used a coupon.
      const { data: confirmedOrder } = await admin
        .from("orders").select("coupon_code").eq("id", orderId).maybeSingle();
      if (confirmedOrder?.coupon_code) {
        const { data: cpn } = await admin
          .from("coupons").select("id, times_used").ilike("code", confirmedOrder.coupon_code).maybeSingle();
        if (cpn) await admin.from("coupons").update({ times_used: cpn.times_used + 1 }).eq("id", cpn.id);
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
    // Return 500 so Razorpay retries — do NOT swallow payment webhooks.
    console.error("[razorpay webhook] Unhandled error:", err);
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
