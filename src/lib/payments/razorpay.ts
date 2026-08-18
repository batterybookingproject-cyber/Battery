import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay integration (documentation section 13.1).
 *
 * Talks to the REST API directly with fetch — no SDK — so there is no extra
 * dependency and the request shapes are visible. Card data never reaches this
 * server: the browser posts it straight to Razorpay's PCI-DSS environment and
 * we only ever see identifiers and a signature.
 */

export const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? "";
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

export const isRazorpayConfigured = Boolean(razorpayKeyId && razorpayKeySecret);
export const isWebhookConfigured = Boolean(razorpayWebhookSecret);

export const PAYMENTS_NOT_CONFIGURED =
  "Online payment is not connected yet. Add your Razorpay keys to .env.local to enable it.";

const API = "https://api.razorpay.com/v1";

function authHeader(): string {
  return "Basic " + Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString("base64");
}

/** Constant-time compare so a signature cannot be guessed byte by byte. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

/**
 * Creates the Razorpay order the browser checkout opens against.
 * `amountInPaise` must be an integer — Razorpay rejects fractional amounts.
 */
export async function createRazorpayOrder(params: {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  if (!isRazorpayConfigured) throw new Error(PAYMENTS_NOT_CONFIGURED);

  const response = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: params.amountInPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
      payment_capture: 1,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Razorpay order creation failed (${response.status}): ${detail}`);
  }
  return response.json();
}

/**
 * Verifies the handshake the browser returns after a successful payment.
 * Razorpay signs `${order_id}|${payment_id}` with the key secret.
 *
 * This is the only thing standing between a real payment and a forged one —
 * an order must never be confirmed on the browser's say-so alone.
 */
export function verifyCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (!razorpayKeySecret) return false;
  const expected = createHmac("sha256", razorpayKeySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");
  return safeEqual(expected, params.signature);
}

/**
 * Verifies a webhook. Razorpay signs the raw request body with the webhook
 * secret, which is a different secret from the API key.
 */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!razorpayWebhookSecret || !signature) return false;
  const expected = createHmac("sha256", razorpayWebhookSecret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

export type RazorpayPayment = {
  id: string;
  order_id: string;
  status: string;
  amount: number;
  method?: string;
  error_description?: string;
};

/** Reads a payment back from Razorpay so the amount can be checked server side. */
export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPayment> {
  if (!isRazorpayConfigured) throw new Error(PAYMENTS_NOT_CONFIGURED);

  const response = await fetch(`${API}/payments/${paymentId}`, {
    headers: { Authorization: authHeader() },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Razorpay payment lookup failed (${response.status})`);
  }
  return response.json();
}

/** Razorpay's method strings mapped onto our payment_method enum. */
export function toPaymentMethod(method: string | undefined): "upi" | "card" | "netbanking" | "wallet" | "emi" {
  switch (method) {
    case "upi": return "upi";
    case "netbanking": return "netbanking";
    case "wallet": return "wallet";
    case "emi": return "emi";
    default: return "card";
  }
}
