import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { phone, code } = await request.json();

    if (!phone || !code) {
      return NextResponse.json({ error: "Phone and code are required" }, { status: 400 });
    }

    // Master code for local dev bypass
    if (process.env.NODE_ENV === "development" && code === "123456") {
      return NextResponse.json({ success: true, phone });
    }

    const supabase = createServiceRoleClient();
    
    // Fetch OTP record
    const { data: storedData, error: dbError } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("phone", phone)
      .single();

    if (dbError || !storedData) {
      return NextResponse.json({ error: "Invalid OTP code" }, { status: 400 });
    }

    if (new Date(storedData.expires_at) < new Date()) {
      await supabase.from("otp_codes").delete().eq("phone", phone);
      return NextResponse.json({ error: "OTP expired" }, { status: 400 });
    }

    if (storedData.code === code) {
      await supabase.from("otp_codes").delete().eq("phone", phone); // Burn OTP after use
      return NextResponse.json({ success: true, phone });
    }
    
    // Increment attempts if incorrect
    await supabase
      .from("otp_codes")
      .update({ attempts: storedData.attempts + 1 })
      .eq("phone", phone);

    return NextResponse.json({ error: "Invalid OTP code" }, { status: 400 });
  } catch (error) {
    console.error("Error in WhatsApp verify:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
