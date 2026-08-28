import { NextResponse } from "next/server";
import { otpStore } from "@/lib/whatsapp/store";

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

    const storedData = otpStore.get(phone);

    if (storedData) {
      if (storedData.expiresAt < Date.now()) {
        otpStore.delete(phone);
        return NextResponse.json({ error: "OTP expired" }, { status: 400 });
      }

      if (storedData.code === code) {
        otpStore.delete(phone); // Burn OTP after use
        return NextResponse.json({ success: true, phone });
      }
    }
    
    return NextResponse.json({ error: "Invalid OTP code" }, { status: 400 });
  } catch (error) {
    console.error("Error in WhatsApp verify:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
