import { NextResponse, type NextRequest } from "next/server";
import { sendLowStockDigest } from "@/lib/email/send";

/**
 * Daily low-stock digest to the desk (documentation section 14).
 *
 * Point a scheduler at this once a day. Protected by a shared secret rather
 * than a session, because a cron caller has no cookies.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  }

  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
    ?? new URL(request.url).searchParams.get("token");

  if (provided !== secret) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const count = await sendLowStockDigest();
  return NextResponse.json({ ok: true, lowStockItems: count });
}
