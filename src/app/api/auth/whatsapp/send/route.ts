import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { phone } = await request.json();
    
    if (!phone) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
    }

    // Generate 6-digit OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store with 5-minute expiration in Supabase
    const supabase = createServiceRoleClient();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    
    const { error: dbError } = await supabase
      .from("otp_codes")
      .upsert({
        phone,
        code,
        expires_at: expiresAt,
        attempts: 0
      });

    if (dbError) {
      console.error("Database error storing OTP:", dbError);
      return NextResponse.json({ error: "Failed to generate OTP", step: "database", detail: dbError.message }, { status: 500 });
    }

    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!token || !phoneId) {
      console.log(`[WhatsApp] Missing env vars - TOKEN: ${!!token}, PHONE_ID: ${!!phoneId}`);
      // DEVELOPMENT MODE: Simulated WhatsApp Delivery
      console.log(`📲 SIMULATED WHATSAPP MESSAGE TO ${phone} | OTP: ${code}`);
      return NextResponse.json({ success: true, simulated: true });
    }

    // Format phone: ensure country code, no + sign
    const formattedPhone = phone.replace(/[\s\-\+]/g, "");
    const recipient = formattedPhone.startsWith("91") ? formattedPhone : `91${formattedPhone}`;

    // PRODUCTION: Send OTP via WhatsApp authentication template
    const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: "battery_otp",
          language: { code: "en" },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: code }]
            },
            {
              type: "button",
              sub_type: "url",
              index: "0",
              parameters: [{ type: "text", text: code }]
            }
          ]
        }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("WhatsApp API Error:", JSON.stringify(result, null, 2));
      return NextResponse.json({ 
        error: "Failed to send WhatsApp message",
        step: "whatsapp_api",
        detail: result?.error?.message || "Unknown error"
      }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in WhatsApp send:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      step: "exception",
      detail: (error as Error).message 
    }, { status: 500 });
  }
}
