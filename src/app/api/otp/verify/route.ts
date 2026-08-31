import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalisePhone } from "@/lib/otp/store";

const verifySchema = z.object({
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  code: z.string().trim().length(6, "OTP must be 6 digits."),
});

/**
 * POST /api/otp/verify
 * Body: { phone: "+91 98765 43210", code: "123456" }
 *
 * Verifies the OTP for the given phone number.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input." },
        { status: 400 },
      );
    }

    const supabase = (await import("@/lib/supabase/server")).createServiceRoleClient();
    
    const { data: storedData, error: dbError } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("phone", parsed.data.phone)
      .single();

    if (dbError || !storedData) {
      return NextResponse.json({ error: "Invalid OTP code", verified: false }, { status: 400 });
    }

    if (new Date(storedData.expires_at) < new Date()) {
      await supabase.from("otp_codes").delete().eq("phone", parsed.data.phone);
      return NextResponse.json({ error: "OTP expired", verified: false }, { status: 400 });
    }

    if (storedData.code !== parsed.data.code) {
      await supabase
        .from("otp_codes")
        .update({ attempts: storedData.attempts + 1 })
        .eq("phone", parsed.data.phone);
      return NextResponse.json({ error: "Invalid OTP code", verified: false }, { status: 400 });
    }

    // Success - burn OTP
    await supabase.from("otp_codes").delete().eq("phone", parsed.data.phone);

    const normalised = normalisePhone(parsed.data.phone);
    return NextResponse.json({
      verified: true,
      phone: `+${normalised}`,
      message: "Phone number verified successfully.",
    });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
