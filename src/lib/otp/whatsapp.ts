/**
 * WhatsApp OTP sender.
 *
 * Uses the WhatsApp Business API (or a provider like Twilio, Msg91, etc.)
 * to send the OTP code. For now, this is a placeholder that logs the OTP
 * to the console. Replace the `sendWhatsAppMessage` function with your
 * actual WhatsApp API integration.
 *
 * Popular options for India:
 *   - Msg91:  https://msg91.com
 *   - Twilio: https://www.twilio.com/whatsapp
 *   - Gupshup: https://www.gupshup.io
 *   - Interakt: https://www.interakt.shop
 */

import { normalisePhone } from "./store";

/**
 * Send an OTP code to the given phone number via WhatsApp.
 *
 * In development, this logs to the console. In production, replace with
 * your WhatsApp Business API call.
 */
export async function sendWhatsAppOtp(phone: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const normalised = normalisePhone(phone);
  const formattedPhone = `+${normalised}`;

  // ─── Development: log to console ───────────────────────────────────
  if (process.env.NODE_ENV === "development" || !process.env.WHATSAPP_API_KEY) {
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║  WhatsApp OTP for ${formattedPhone}`);
    console.log(`║  Code: ${code}`);
    console.log(`║  (development mode — not sent)      ║`);
    console.log(`╚══════════════════════════════════════╝\n`);
    return { ok: true };
  }

  // ─── Production: call your WhatsApp API ────────────────────────────
  // Example with a generic API (replace with your provider):
  try {
    const response = await fetch(process.env.WHATSAPP_API_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.WHATSAPP_API_KEY}`,
      },
      body: JSON.stringify({
        phone: formattedPhone,
        message: `Your BatteryBooking verification code is: ${code}. Valid for 5 minutes. Do not share this code with anyone.`,
      }),
    });

    if (!response.ok) {
      console.error("WhatsApp API error:", await response.text());
      return { ok: false, error: "Could not send OTP. Please try again." };
    }

    return { ok: true };
  } catch (err) {
    console.error("WhatsApp send failed:", err);
    return { ok: false, error: "Could not send OTP. Please try again." };
  }
}
