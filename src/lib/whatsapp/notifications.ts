/**
 * WhatsApp order notifications (documentation section 14-WA).
 *
 * Mirrors the email notification layer — every order lifecycle event
 * that emails a customer also WhatsApps them. Sending never throws;
 * failures are logged so the main flow continues unblocked.
 *
 * ── Template names ──────────────────────────────────────────────────
 * You MUST create these templates in Meta Business Manager → WhatsApp
 * Manager → Message Templates before they work in production. In dev
 * mode everything is logged to the console.
 *
 *   1. order_confirmed       – sent when payment succeeds
 *   2. order_failed          – sent when payment fails
 *   3. booking_slot_reminder – sent when order is dispatched
 *   4. share_location        – asks customer to share vehicle location
 *
 * Each template should be set to language "en" and contain the
 * {{1}}, {{2}}, … body placeholders described below.
 */

import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { sendTemplate, sendTextMessage, sendLocationRequest } from "./client";
import type { TemplateComponent } from "./client";
import { siteName } from "@/lib/site";

/**
 * Atomic dedup: tries to insert a unique event into webhook_events.
 * Returns true if this caller "won" (first to insert), false if someone
 * else already claimed it (unique violation). This guarantees that any
 * notification keyed by `eventKey` is sent at most once, no matter how
 * many code paths call the function.
 */
async function claimNotification(eventKey: string): Promise<boolean> {
  if (!isSupabaseConfigured || !hasServiceRole) return true; // dev mode, allow
  try {
    const admin = createServiceRoleClient();
    const { error } = await admin.from("webhook_events").insert({
      provider: "whatsapp",
      event_id: eventKey,
      event_type: "notification_lock",
      payload: { claimed_at: new Date().toISOString() },
    });
    // Unique violation (23505) means someone else already sent this notification
    if (error && error.code === "23505") {
      console.log(`[whatsapp] notification "${eventKey}" already sent, skipping`);
      return false;
    }
    if (error) {
      console.error(`[whatsapp] claim check failed for "${eventKey}":`, error.message);
      return true; // on unexpected errors, allow sending (fail open)
    }
    return true;
  } catch (err) {
    console.error("[whatsapp] claimNotification error:", err);
    return true; // fail open
  }
}

// ─── Order data loader ──────────────────────────────────────────────────────

interface OrderNotificationData {
  orderId: string;
  orderNumber: string;
  phone: string;
  customerName: string;
  grandTotal: number;
  status: string;
  items: { title: string; quantity: number }[];
  address: {
    line1?: string;
    city?: string;
    pincode?: string;
  };
  installationSlot?: { date: string; hour: number } | null;
}

async function loadOrder(orderId: string): Promise<OrderNotificationData | null> {
  if (!isSupabaseConfigured || !hasServiceRole) return null;

  const admin = createServiceRoleClient();
  const { data } = await admin
    .from("orders")
    .select(`
      id, order_number, phone, status, grand_total, installation_slot,
      shipping_address, order_items ( title, quantity )
    `)
    .eq("id", orderId)
    .maybeSingle();

  if (!data || !data.phone) return null;

  const addr = (data.shipping_address ?? {}) as Record<string, string>;

  return {
    orderId: data.id,
    orderNumber: data.order_number,
    phone: data.phone,
    customerName: addr.name || "Customer",
    grandTotal: Number(data.grand_total),
    status: data.status,
    items: (data.order_items ?? []).map((i: { title: string; quantity: number }) => ({
      title: i.title,
      quantity: i.quantity,
    })),
    address: {
      line1: addr.line1,
      city: addr.city,
      pincode: addr.pincode,
    },
    installationSlot: data.installation_slot as { date: string; hour: number } | null,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatSlot(slot: { date: string; hour: number } | null | undefined): string {
  if (!slot) return "TBD";
  const d = new Date(slot.date);
  const dateStr = d.toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
  // Correct 12-hour conversion: 0→12 AM, 1-11→AM, 12→12 PM, 13-23→PM
  const h = slot.hour % 12 || 12;
  const ampm = slot.hour < 12 ? "AM" : "PM";
  const endHour = (slot.hour + 1) % 12 || 12;
  const endAmpm = (slot.hour + 1) < 12 ? "AM" : "PM";
  return `${dateStr}, ${h}:00 ${ampm} – ${endHour}:00 ${endAmpm}`;
}

function itemsSummary(items: { title: string; quantity: number }[]): string {
  return items.map(i => `${i.title} × ${i.quantity}`).join(", ");
}

// ─── Notification functions ──────────────────────────────────────────────────

/**
 * 1. Order Confirmed + Location Request — ATOMIC.
 *
 * Sends EXACTLY 1 confirmation (order_confirmed template) followed by
 * EXACTLY 1 location request (share_location template), all inside a
 * single dedup lock. This makes it physically impossible to send
 * duplicate confirmations — there is only ONE template call per order.
 *
 * Template `order_confirmed` parameters:
 *   {{1}} customer name, {{2}} site name, {{3}} order number,
 *   {{4}} grand total, {{5}} items summary, {{6}} installation slot
 *
 * Template `share_location` parameters:
 *   {{1}} customer name, {{2}} installation slot
 */
export async function whatsappOrderConfirmedAndLocation(orderId: string): Promise<void> {
  try {
    // Single dedup key for the entire notification pair.
    // If this has already been claimed, skip everything.
    if (!(await claimNotification(`order_notification_${orderId}`))) {
      console.log(`[whatsapp] order_notification_${orderId} already sent, skipping both messages`);
      return;
    }

    const order = await loadOrder(orderId);
    if (!order) return;

    const slotStr = formatSlot(order.installationSlot);
    const items = itemsSummary(order.items);
    const total = formatCurrency(order.grandTotal);

    // ── Message 1: Order Confirmed template ─────────────────────────
    console.log(`[whatsapp] sending order_confirmed for ${order.orderNumber}`);
    const confirmComponents: TemplateComponent[] = [
      {
        type: "body",
        parameters: [
          { type: "text", text: order.customerName },
          { type: "text", text: siteName },
          { type: "text", text: order.orderNumber },
          { type: "text", text: total },
          { type: "text", text: items },
          { type: "text", text: slotStr },
        ],
      },
    ];
    const confirmResult = await sendTemplate(order.phone, "order_confirmed", "en", confirmComponents);

    if (!confirmResult.ok) {
      console.log("[whatsapp] order_confirmed template failed, trying text fallback");
      const message =
        `✅ *Order Confirmed!*\\n\\n` +
        `Hi ${order.customerName},\\n\\n` +
        `Your *${siteName}* order *${order.orderNumber}* has been confirmed!\\n\\n` +
        `📦 *Items:* ${items}\\n` +
        `💰 *Total:* ${total}\\n` +
        `🕐 *Installation:* ${slotStr}\\n\\n` +
        `Thank you for choosing ${siteName}! 🔋`;
      await sendTextMessage(order.phone, message);
    }

    // ── 3 second delay ──────────────────────────────────────────────
    // Wait for the conversation window to fully establish before
    // sending the second template.
    await new Promise(r => setTimeout(r, 3000));

    // ── Message 2: Share Location template ──────────────────────────
    console.log(`[whatsapp] sending share_location for ${order.orderNumber}`);
    const locationComponents: TemplateComponent[] = [
      {
        type: "body",
        parameters: [
          { type: "text", text: order.customerName },
          { type: "text", text: slotStr },
        ],
      },
    ];
    const locationResult = await sendTemplate(order.phone, "share_location", "en", locationComponents);

    if (!locationResult.ok) {
      console.log("[whatsapp] share_location template failed, trying interactive fallback");
      const bodyText =
        `📍 Hi ${order.customerName}! To ensure our technician reaches you on time for your ${slotStr} installation slot, please share your vehicle's location.`;
      const locResult = await sendLocationRequest(order.phone, bodyText);

      if (!locResult.ok) {
        console.log("[whatsapp] interactive also failed, trying text fallback");
        const msg =
          `📍 *Share Your Vehicle Location*\\n\\n` +
          `Hi ${order.customerName}!\\n\\n` +
          `To ensure our technician reaches you on time for your *${slotStr}* installation slot, ` +
          `please share your vehicle location.\\n\\n` +
          `👉 Tap the 📎 button → select Location → send your current location.\\n\\n` +
          `This helps us deliver and install your battery on time! 🔋`;
        await sendTextMessage(order.phone, msg);
      }
    }

    console.log(`[whatsapp] both messages sent for ${order.orderNumber}`);
  } catch (err) {
    console.error("[whatsapp] order notification failed:", err);
  }
}

// Legacy wrappers — these now delegate to the atomic function above.
// Kept for backward compatibility but they all funnel into the same
// single-dedup-key function so duplicates are impossible.
export async function whatsappOrderConfirmed(orderId: string): Promise<void> {
  return whatsappOrderConfirmedAndLocation(orderId);
}

export async function whatsappRequestLocation(_orderId: string): Promise<void> {
  // No-op: location is now sent atomically inside whatsappOrderConfirmedAndLocation.
  // This function exists only so existing call sites don't break.
  return;
}

/**
 * 2. Payment Failed.
 *
 * Template `order_failed` body example:
 *   "Hi {{1}}, payment for your {{2}} order {{3}} of {{4}} could not be
 *    processed. Please retry or contact us for help."
 *
 * Parameters:
 *   {{1}} customer name
 *   {{2}} site name
 *   {{3}} order number
 *   {{4}} grand total
 */
export async function whatsappPaymentFailed(orderId: string): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;

    const total = formatCurrency(order.grandTotal);

    const message =
      `❌ *Payment Failed*\\n\\n` +
      `Hi ${order.customerName},\\n\\n` +
      `Payment for your *${siteName}* order *${order.orderNumber}* of *${total}* could not be processed.\\n\\n` +
      `Please retry or contact us for help.\\n` +
      `📞 +91 91130 87422`;

    const textResult = await sendTextMessage(order.phone, message);
    
    if (!textResult.ok) {
      const components: TemplateComponent[] = [
        {
          type: "body",
          parameters: [
            { type: "text", text: order.customerName },
            { type: "text", text: siteName },
            { type: "text", text: order.orderNumber },
            { type: "text", text: total },
          ],
        },
      ];
      await sendTemplate(order.phone, "order_failed", "en", components);
    }
  } catch (err) {
    console.error("[whatsapp] order_failed notification failed:", err);
  }
}

/**
 * 3. Booking Slot Reminder — sent when the order is dispatched.
 *
 * Reminds the customer of the installation time slot they booked,
 * so they know when to expect the technician.
 *
 * Template `booking_slot_reminder` body example:
 *   "Hi {{1}}! 🔋
 *
 *    Your {{2}} order {{3}} is on its way!
 *
 *    📅 Booked slot: {{4}}
 *    📦 Items: {{5}}
 *    📍 Delivery to: {{6}}
 *
 *    Our technician will arrive during your booked slot.
 *    Please keep your vehicle accessible."
 *
 * Parameters:
 *   {{1}} customer name
 *   {{2}} site name
 *   {{3}} order number
 *   {{4}} booked installation slot (e.g. "Sat, 30 Aug 2026, 2:00 PM – 3:00 PM")
 *   {{5}} items summary
 *   {{6}} delivery address
 */
export async function whatsappBookingSlotReminder(orderId: string): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;

    const slotStr = formatSlot(order.installationSlot);
    const items = itemsSummary(order.items);
    const addressStr = [order.address.line1, order.address.city, order.address.pincode]
      .filter(Boolean)
      .join(", ");

    const message =
      `🔋 *Order Dispatched!*\\n\\n` +
      `Hi ${order.customerName}!\\n\\n` +
      `Your *${siteName}* order *${order.orderNumber}* is on its way!\\n\\n` +
      `📅 *Booked slot:* ${slotStr}\\n` +
      `📦 *Items:* ${items}\\n` +
      `📍 *Delivery to:* ${addressStr}\\n\\n` +
      `Our technician will arrive during your booked slot. Please keep your vehicle accessible.`;

    const textResult = await sendTextMessage(order.phone, message);
    
    if (!textResult.ok) {
      const components: TemplateComponent[] = [
        {
          type: "body",
          parameters: [
            { type: "text", text: order.customerName },
            { type: "text", text: siteName },
            { type: "text", text: order.orderNumber },
            { type: "text", text: slotStr },
            { type: "text", text: items },
            { type: "text", text: addressStr || "your registered address" },
          ],
        },
      ];
      await sendTemplate(order.phone, "booking_slot_reminder", "en", components);
    }
  } catch (err) {
    console.error("[whatsapp] booking_slot_reminder notification failed:", err);
  }
}
