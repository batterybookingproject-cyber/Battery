import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalisePhone } from "@/lib/otp/store";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

const schema = z.object({
  phone: z.string().trim().min(10, "Enter a valid phone number."),
  orderNumber: z.string().trim().min(1, "Order number is required."),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 },
      );
    }

    if (!isSupabaseConfigured || !hasServiceRole) {
      return NextResponse.json({ order: null });
    }

    const normalised = normalisePhone(parsed.data.phone);
    const digits10 = normalised.startsWith("91") ? normalised.slice(2) : normalised;
    const phoneVariants = [...new Set([`+${normalised}`, normalised, digits10, parsed.data.phone])];

    const admin = createServiceRoleClient();

    const { data: order, error } = await admin
      .from("orders")
      .select(`
        id, order_number, status, payment_status, grand_total, placed_at, created_at,
        email, phone, subtotal, discount_total, shipping_total, tax_total, coupon_code,
        exchange_old_battery, shipping_address,
        order_items ( id, title, sku, quantity, unit_price, line_total, warranty_months, product_id, variant_id,
          products ( product_images ( url, alt_text, is_primary, sort_order ) ) ),
        order_status_history ( from_status, to_status, changed_at ),
        shipments ( courier_name, awb_number, tracking_url, shipped_at ),
        returns ( id, status, reason, order_item_id )
      `)
      .eq("order_number", parsed.data.orderNumber)
      .in("phone", phoneVariants)
      .maybeSingle();

    if (error) {
      console.error("[account/orders/detail] Query failed:", error.message);
      return NextResponse.json({ order: null });
    }

    if (!order) {
      return NextResponse.json({ order: null });
    }

    const itemIds = (order.order_items ?? []).map((i) => i.id);
    const { data: warranties } = itemIds.length
      ? await admin.from("warranty_registrations")
          .select("id, order_item_id, expires_at").in("order_item_id", itemIds)
      : { data: [] };

    return NextResponse.json({
      order: { ...order, warranty_registrations: warranties ?? [] },
    });
  } catch (err) {
    console.error("[account/orders/detail] Error:", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
