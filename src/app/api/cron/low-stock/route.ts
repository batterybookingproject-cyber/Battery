import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { sendLowStockDigest } from "@/lib/email/send";

/**
 * Daily low-stock digest to the desk (documentation section 14).
 *
 * Point a scheduler at this once a day. Protected by a shared secret
 * in the Authorization header — never accepted as a query parameter,
 * because query strings leak into logs and referrer headers.
 */
export const dynamic = "force-dynamic";

/** Constant-time comparison so the secret cannot be guessed byte by byte. */
function secretsMatch(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  }

  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!provided || !secretsMatch(provided, secret)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const count = await sendLowStockDigest();
  return NextResponse.json({ ok: true, lowStockItems: count });
}
