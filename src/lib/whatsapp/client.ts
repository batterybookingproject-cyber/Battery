/**
 * WhatsApp Business Cloud API client.
 *
 * Sends messages through Meta's Cloud API using the official phone number ID
 * and access token stored in environment variables.
 *
 * In development or when credentials are missing, every call logs its payload
 * to the console and returns success — production sends never block order flow
 * even on failure.
 *
 * Required env vars:
 *   WHATSAPP_ACCESS_TOKEN   – permanent or system-user token from Meta
 *   WHATSAPP_PHONE_NUMBER_ID – the sending phone number's ID (not the number)
 *
 * @see https://developers.facebook.com/docs/whatsapp/cloud-api
 */

import { normalisePhone } from "@/lib/otp/store";

// ─── Config ──────────────────────────────────────────────────────────────────
const accessToken = process.env.WHATSAPP_ACCESS_TOKEN ?? "";
const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
const apiVersion = "v21.0";
const baseUrl = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

export const isWhatsAppConfigured =
  Boolean(accessToken) &&
  accessToken !== "your_token_here" &&
  Boolean(phoneNumberId) &&
  phoneNumberId !== "your_phone_id_here";

// ─── Types ───────────────────────────────────────────────────────────────────

/** A single text-body parameter inside a WhatsApp template component. */
export type TemplateParam = { type: "text"; text: string };

export type TemplateComponent = {
  type: "body" | "header" | "button";
  sub_type?: "url" | "quick_reply";
  index?: number;
  parameters: TemplateParam[];
};

export type SendResult = { ok: boolean; messageId?: string; error?: string };

// ─── Internal helpers ────────────────────────────────────────────────────────

function formatPhone(phone: string): string {
  const digits = normalisePhone(phone);
  // Cloud API wants country code without the "+" prefix
  return digits;
}

function devLog(to: string, payload: Record<string, unknown>): void {
  console.log("\n╔══════════════════════════════════════════════════════════╗");
  console.log(`║  WhatsApp → ${to}`);
  console.log(`║  Type: ${payload.type}`);
  if (payload.type === "template") {
    const tpl = payload.template as Record<string, unknown>;
    console.log(`║  Template: ${tpl.name}`);
  }
  if (payload.type === "text") {
    const txt = payload.text as Record<string, unknown>;
    console.log(`║  Body: ${String(txt.body).slice(0, 120)}`);
  }
  console.log("║  (dev mode — not sent)");
  console.log("╚══════════════════════════════════════════════════════════╝\n");
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Send a WhatsApp **template** message.
 *
 * Templates must be pre-approved on Meta's Business Manager. You create them
 * once and reference them by name here.
 */
export async function sendTemplate(
  to: string,
  templateName: string,
  languageCode: string,
  components: TemplateComponent[] = [],
): Promise<SendResult> {
  const recipient = formatPhone(to);

  const payload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      ...(components.length > 0 ? { components } : {}),
    },
  };

  if (!isWhatsAppConfigured) {
    devLog(recipient, payload);
    return { ok: true, messageId: "dev-mode" };
  }

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error(`[whatsapp] template "${templateName}" to ${recipient} failed (${res.status}):`, detail);
      return { ok: false, error: `${res.status}: ${detail.slice(0, 300)}` };
    }

    const data = await res.json();
    const messageId = data?.messages?.[0]?.id ?? "";
    return { ok: true, messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[whatsapp] template "${templateName}" to ${recipient} threw:`, msg);
    return { ok: false, error: msg };
  }
}

/**
 * Send a free-form **text** message.
 *
 * Only works within the 24-hour customer-service window (i.e. the customer
 * must have messaged you first within the last 24 h). For outbound messages
 * outside that window, use a template instead.
 */
export async function sendTextMessage(to: string, body: string): Promise<SendResult> {
  const recipient = formatPhone(to);

  const payload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "text",
    text: { preview_url: false, body },
  };

  if (!isWhatsAppConfigured) {
    devLog(recipient, payload);
    return { ok: true, messageId: "dev-mode" };
  }

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error(`[whatsapp] text to ${recipient} failed (${res.status}):`, detail);
      return { ok: false, error: `${res.status}: ${detail.slice(0, 300)}` };
    }

    const data = await res.json();
    return { ok: true, messageId: data?.messages?.[0]?.id ?? "" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[whatsapp] text to ${recipient} threw:`, msg);
    return { ok: false, error: msg };
  }
}

/**
 * Send an interactive **location-request** message.
 *
 * This asks the customer to share their live location so you can dispatch
 * the delivery technician to the right spot.
 */
export async function sendLocationRequest(to: string, bodyText: string): Promise<SendResult> {
  const recipient = formatPhone(to);

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "interactive",
    interactive: {
      type: "location_request_message",
      body: { text: bodyText },
      action: { name: "send_location" },
    },
  };

  if (!isWhatsAppConfigured) {
    devLog(recipient, { ...payload, type: "location_request" });
    return { ok: true, messageId: "dev-mode" };
  }

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error(`[whatsapp] location-request to ${recipient} failed (${res.status}):`, detail);
      return { ok: false, error: `${res.status}: ${detail.slice(0, 300)}` };
    }

    const data = await res.json();
    return { ok: true, messageId: data?.messages?.[0]?.id ?? "" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[whatsapp] location-request to ${recipient} threw:`, msg);
    return { ok: false, error: msg };
  }
}
