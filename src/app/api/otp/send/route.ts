import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createOtp, normalisePhone } from "@/lib/otp/store";
import { sendWhatsAppOtp } from "@/lib/otp/whatsapp";
import { checkRateLimit, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";

const phoneSchema = z.object({
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
});

/**
 * POST /api/otp/send
 * Body: { phone: "+91 98765 43210" }
 *
 * Creates a 6-digit OTP and sends it via WhatsApp.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = phoneSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid phone number." },
        { status: 400 },
      );
    }

    // Rate limit: 3 OTPs per phone per 10 minutes
    const normalised = normalisePhone(parsed.data.phone);
    if (!await checkRateLimit("otp", normalised)) {
      return NextResponse.json({ error: TOO_MANY_REQUESTS }, { status: 429 });
    }

    const code = createOtp(parsed.data.phone);
    const result = await sendWhatsAppOtp(parsed.data.phone, code);

    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "Could not send OTP." }, { status: 500 });
    }

    return NextResponse.json({
      message: "OTP sent to your WhatsApp. Valid for 5 minutes.",
      phone: `+${normalised}`,
    });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
