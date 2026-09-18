/**
 * Transactional email templates (documentation section 14).
 *
 * Pure functions returning subject + html + text, with no mail-provider import,
 * so every message can be rendered and asserted on in a test.
 *
 * Inline styles only: mail clients strip <style> blocks and know nothing about
 * external CSS.
 */

export type Email = { subject: string; html: string; text: string };

export type OrderLine = { title: string; quantity: number; lineTotal: number };

export type OrderEmailData = {
  orderNumber: string;
  customerName: string;
  lines: OrderLine[];
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  address?: { line1?: string; city?: string; pincode?: string };
  siteUrl: string;
};

const money = (value: number) =>
  "₹" + Math.round(value).toLocaleString("en-IN");

/** Mail clients are unreliable at escaping, so do it ourselves. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BRAND = "#2456b8";
const INK = "#111827";
const MUTED = "#6b7280";

function layout(heading: string, body: string, cta?: { label: string; href: string }): string {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f7f3ec;font-family:Helvetica,Arial,sans-serif;color:${INK}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="padding:22px 28px;background:${INK};color:#ffffff;font-size:18px;font-weight:bold">BatteryBooking</td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3">${heading}</h1>
          ${body}
          ${cta ? `<p style="margin:26px 0 0"><a href="${cta.href}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px">${cta.label}</a></p>` : ""}
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid #eceff3;color:${MUTED};font-size:12px">
          BatteryBooking · Bengaluru · <a href="tel:+919113087422" style="color:${MUTED}">+91 91130 87422</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function lineTable(lines: OrderLine[], data: OrderEmailData): string {
  const rows = lines.map(line => `
    <tr>
      <td style="padding:7px 0;font-size:14px">${escapeHtml(line.title)} <span style="color:${MUTED}">× ${line.quantity}</span></td>
      <td style="padding:7px 0;text-align:right;font-size:14px">${money(line.lineTotal)}</td>
    </tr>`).join("");

  const totals = [
    ["Subtotal", money(data.subtotal)],
    ...(data.discountTotal > 0 ? [["Discount", "− " + money(data.discountTotal)]] : []),
    ["Delivery", data.shippingTotal > 0 ? money(data.shippingTotal) : "Free"],
  ].map(([label, value]) => `
    <tr><td style="padding:4px 0;color:${MUTED};font-size:13px">${label}</td>
        <td style="padding:4px 0;text-align:right;color:${MUTED};font-size:13px">${value}</td></tr>`).join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="margin:18px 0;border-top:1px solid #eceff3;border-bottom:1px solid #eceff3">
    ${rows}${totals}
    <tr><td style="padding:10px 0 0;font-weight:bold;font-size:15px">Total</td>
        <td style="padding:10px 0 0;text-align:right;font-weight:bold;font-size:15px">${money(data.grandTotal)}</td></tr>
  </table>`;
}

function plainOrder(data: OrderEmailData): string {
  return [
    ...data.lines.map(l => `- ${l.title} x${l.quantity}  ${money(l.lineTotal)}`),
    `Subtotal: ${money(data.subtotal)}`,
    data.discountTotal > 0 ? `Discount: -${money(data.discountTotal)}` : "",
    `Delivery: ${data.shippingTotal > 0 ? money(data.shippingTotal) : "Free"}`,
    `Total: ${money(data.grandTotal)}`,
  ].filter(Boolean).join("\n");
}

// ---------------------------------------------------------------------------

export function orderConfirmation(data: OrderEmailData): Email {
  const link = `${data.siteUrl}/checkout/success/${data.orderNumber}`;
  return {
    subject: `Order ${data.orderNumber} confirmed`,
    html: layout(
      `Thanks ${escapeHtml(data.customerName)}, your order is confirmed.`,
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         We are preparing order <b style="color:${INK}">${escapeHtml(data.orderNumber)}</b> for delivery.
         Our technician will call to confirm your installation slot.</p>
       ${lineTable(data.lines, data)}`,
      { label: "View your order", href: link },
    ),
    text: `Thanks ${data.customerName}, order ${data.orderNumber} is confirmed.\n\n${plainOrder(data)}\n\n${link}`,
  };
}

/**
 * Deliveries are made by our own team, so there is no courier or AWB to quote
 * and nothing for the customer to track. The parameters stay optional rather
 * than being removed, so a future courier partnership would not need this
 * signature changed back.
 */
export function orderShipped(data: OrderEmailData & {
  courier?: string; awb?: string | null; trackingUrl?: string | null;
}): Email {
  const track = data.trackingUrl || `${data.siteUrl}/account/orders/${data.orderNumber}`;
  return {
    subject: `Order ${data.orderNumber} is on its way`,
    html: layout(
      "Your battery is on its way.",
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         Order <b style="color:${INK}">${escapeHtml(data.orderNumber)}</b> is out for delivery.
         Our team will fit it for you — there is nothing for you to arrange.</p>`,
      { label: "View your order", href: track },
    ),
    text: `Order ${data.orderNumber} is out for delivery. Our team will deliver and install it.\n${track}`,
  };
}

export function orderDelivered(data: OrderEmailData): Email {
  const link = `${data.siteUrl}/account/orders`;
  return {
    subject: `Order ${data.orderNumber} delivered`,
    html: layout(
      "Delivered — enjoy the power.",
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         Order <b style="color:${INK}">${escapeHtml(data.orderNumber)}</b> has been delivered.
         Register the warranty in your account, and tell us how it went.</p>`,
      { label: "Leave a review", href: link },
    ),
    text: `Order ${data.orderNumber} delivered. Register your warranty: ${link}`,
  };
}

export function orderCancelled(data: OrderEmailData & { reason?: string | null }): Email {
  return {
    subject: `Order ${data.orderNumber} cancelled`,
    html: layout(
      "Your order has been cancelled.",
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         Order <b style="color:${INK}">${escapeHtml(data.orderNumber)}</b> was cancelled.
         ${data.reason ? escapeHtml(data.reason) + " " : ""}Any payment already taken is refunded to
         the original method within 5 to 7 working days.</p>`,
      { label: "Continue shopping", href: `${data.siteUrl}/products` },
    ),
    text: `Order ${data.orderNumber} cancelled. ${data.reason ?? ""} Refunds take 5-7 working days.`,
  };
}

export function paymentFailed(data: { orderNumber: string; siteUrl: string; customerName: string }): Email {
  const link = `${data.siteUrl}/checkout`;
  return {
    subject: `Payment for ${data.orderNumber} did not go through`,
    html: layout(
      "That payment didn't complete.",
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         No money has been taken for order <b style="color:${INK}">${escapeHtml(data.orderNumber)}</b>.
         Your cart is exactly as you left it, so you can try again with another method.</p>`,
      { label: "Try again", href: link },
    ),
    text: `Payment for ${data.orderNumber} failed. No money taken. Retry: ${link}`,
  };
}

export function backInStock(data: { productTitle: string; productUrl: string }): Email {
  return {
    subject: `${data.productTitle} is back in stock`,
    html: layout(
      "It's back.",
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         <b style="color:${INK}">${escapeHtml(data.productTitle)}</b> is available again.
         Stock moves quickly, so grab it while it lasts.</p>`,
      { label: "View the battery", href: data.productUrl },
    ),
    text: `${data.productTitle} is back in stock: ${data.productUrl}`,
  };
}

export function newOrderAlert(data: OrderEmailData & { customerEmail: string }): Email {
  return {
    subject: `New order ${data.orderNumber} — ${money(data.grandTotal)}`,
    html: layout(
      `New order ${escapeHtml(data.orderNumber)}`,
      `<p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6">
         From ${escapeHtml(data.customerEmail)}${data.address?.city ? `, ${escapeHtml(data.address.city)} ${escapeHtml(data.address.pincode ?? "")}` : ""}.</p>
       ${lineTable(data.lines, data)}`,
      { label: "Open in admin", href: `${data.siteUrl}/admin/orders/${data.orderNumber}` },
    ),
    text: `New order ${data.orderNumber} from ${data.customerEmail}\n\n${plainOrder(data)}`,
  };
}

export function enquiryAlert(data: {
  name: string; email: string; subject?: string | null; message: string; siteUrl: string;
}): Email {
  return {
    subject: `New enquiry from ${data.name}`,
    html: layout(
      "New enquiry",
      `<p style="margin:0 0 10px;color:${MUTED};font-size:14px">
         <b style="color:${INK}">${escapeHtml(data.name)}</b> · ${escapeHtml(data.email)}</p>
       ${data.subject ? `<p style="margin:0 0 10px;font-size:14px"><b>${escapeHtml(data.subject)}</b></p>` : ""}
       <p style="margin:0;color:${MUTED};font-size:14px;line-height:1.6;white-space:pre-wrap">${escapeHtml(data.message)}</p>`,
      { label: "Open enquiries", href: `${data.siteUrl}/admin/enquiries` },
    ),
    text: `New enquiry from ${data.name} (${data.email})\n\n${data.message}`,
  };
}

export function lowStockDigest(data: {
  items: { title: string; sku: string; stock: number }[]; siteUrl: string;
}): Email {
  const rows = data.items.map(item =>
    `<tr><td style="padding:6px 0;font-size:14px">${escapeHtml(item.title)}<br>
      <span style="color:${MUTED};font-size:12px">${escapeHtml(item.sku)}</span></td>
      <td style="padding:6px 0;text-align:right;font-size:14px">${item.stock} left</td></tr>`).join("");

  return {
    subject: `${data.items.length} ${data.items.length === 1 ? "battery is" : "batteries are"} running low`,
    html: layout(
      "Low stock digest",
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"
              style="margin:6px 0;border-top:1px solid #eceff3">${rows}</table>`,
      { label: "Open inventory", href: `${data.siteUrl}/admin/inventory` },
    ),
    text: data.items.map(i => `${i.title} (${i.sku}): ${i.stock} left`).join("\n"),
  };
}
