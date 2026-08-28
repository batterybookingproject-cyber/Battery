import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase keep-alive ping (prevents free-tier auto-pause).
 *
 * Runs a minimal COUNT query so the connection is exercised without
 * pulling real data. Schedule twice a week via GitHub Actions cron.
 *
 * Protected by the same CRON_SECRET bearer-token pattern used on
 * the low-stock route — never accept the secret as a query param.
 */
export const dynamic = "force-dynamic";

function secretsMatch(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  // ── Auth guard ──────────────────────────────────────────────────────────
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  }

  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!provided || !secretsMatch(provided, secret)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  // ── Supabase ping ────────────────────────────────────────────────────────
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return NextResponse.json({ error: "Supabase env vars not configured" }, { status: 503 });
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false },
  });

  // Cheapest possible query — count rows on an existing table.
  const { count, error } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("[keep-alive] Supabase ping failed:", error.message);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const ts = new Date().toISOString();
  console.log(`[keep-alive] ping ok at ${ts} — products count: ${count}`);

  return NextResponse.json({ ok: true, pingAt: ts, productCount: count });
}
