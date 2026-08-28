import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalisePhone } from "@/lib/otp/store";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

const phoneSchema = z.object({
  phone: z.string().trim().min(10, "Enter a valid phone number."),
});

/**
 * POST /api/account/orders
 * Body: { phone: "+919876543210" }
 *
 * Returns orders placed with the given phone number.
 * Uses the service role client so RLS doesn't block it —
 * the phone verification at the account gate is the auth layer.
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

    if (!isSupabaseConfigured || !hasServiceRole) {
      return NextResponse.json({ orders: [], stats: { totalOrders: 0, activeWarranties: 0 } });
    }

    const normalised = normalisePhone(parsed.data.phone);
    const digits10 = normalised.startsWith("91") ? normalised.slice(2) : normalised;
    // Search all possible stored formats
    const phoneVariants = [...new Set([`+${normalised}`, normalised, digits10, parsed.data.phone])];

    const admin = createServiceRoleClient();

    // Fetch orders matching this phone number
    const { data: orders, error } = await admin
      .from("orders")
      .select(`
        id, order_number, status, payment_status, grand_total, placed_at, created_at,
        phone, email,
        order_items ( id, title, quantity, line_total, products ( product_images ( url, alt_text, is_primary, sort_order ) ) )
      `)
      .in("phone", phoneVariants)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[account/orders] Query failed:", error.message);
      return NextResponse.json({ orders: [], stats: { totalOrders: 0, activeWarranties: 0 } });
    }

    // Basic stats
    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString();
    const stats = {
      totalOrders: orders?.length ?? 0,
      ordersThisYear: (orders ?? []).filter(o => (o.placed_at ?? o.created_at) >= yearStart).length,
      activeWarranties: 0,
    };

    return NextResponse.json({ orders: orders ?? [], stats });
  } catch (err) {
    console.error("[account/orders] Error:", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
