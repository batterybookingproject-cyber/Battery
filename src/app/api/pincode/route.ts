import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Public pincode availability check.
 *
 *   GET /api/pincode?code=560001
 *
 * Returns whether delivery is available at the given pincode, along with the
 * area name, delivery estimate, and shipping zone/rate information.
 *
 * This first checks the dedicated `serviceable_pincodes` table, and if not
 * found there, falls back to the `shipping_zones` pincodes array for backward
 * compatibility.
 */
export async function GET(request: NextRequest) {
  try {
    const code = new URL(request.url).searchParams.get("code")?.trim() ?? "";

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { serviceable: false, error: "Enter a valid 6-digit pincode." },
        { status: 400 },
      );
    }

    if (!isSupabaseConfigured) {
      return NextResponse.json(
        { serviceable: false, error: "Database not configured." },
        { status: 503 },
      );
    }

    const supabase = await createClient();

    type PinRow = {
      pincode: string;
      area_name: string | null;
      city: string | null;
      state: string | null;
      is_active: boolean;
      delivery_estimate: string | null;
    };

    // 1. Check the dedicated serviceable_pincodes table first.
    const { data: pin } = await supabase
      .from("serviceable_pincodes")
      .select("pincode, area_name, city, state, is_active, delivery_estimate")
      .eq("pincode", code)
      .maybeSingle() as unknown as { data: PinRow | null };

    if (pin) {
      if (!pin.is_active) {
        return NextResponse.json({
          serviceable: false,
          pincode: code,
          area: pin.area_name,
          city: pin.city,
          message: "Delivery to this pincode is temporarily unavailable.",
        });
      }

      // Look up the shipping zone/rate for charge info.
      const zoneInfo = await resolveShippingZone(supabase, code);

      return NextResponse.json({
        serviceable: true,
        pincode: code,
        area: pin.area_name,
        city: pin.city,
        state: pin.state,
        estimate: pin.delivery_estimate ?? zoneInfo.estimate,
        charge: zoneInfo.charge,
        zone: zoneInfo.zone,
      });
    }

    // 2. Fallback: check shipping_zones pincodes array (backward compat).
    const zoneInfo = await resolveShippingZone(supabase, code);
    if (zoneInfo.found) {
      return NextResponse.json({
        serviceable: true,
        pincode: code,
        area: null,
        city: null,
        state: null,
        estimate: zoneInfo.estimate,
        charge: zoneInfo.charge,
        zone: zoneInfo.zone,
      });
    }

    // 3. Not deliverable.
    return NextResponse.json({
      serviceable: false,
      pincode: code,
      message: "We do not deliver to this pincode yet.",
    });
  } catch (err) {
    console.error("[pincode API]", err);
    return NextResponse.json(
      { serviceable: false, error: "Could not check pincode right now." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

type ZoneResult = {
  found: boolean;
  zone: string;
  estimate: string;
  charge: string;
};

async function resolveShippingZone(
  supabase: Awaited<ReturnType<typeof createClient>>,
  pincode: string,
): Promise<ZoneResult> {
  const { data: zones } = await supabase
    .from("shipping_zones")
    .select("name, pincodes, shipping_rates ( name, amount, free_above_value, delivery_estimate, is_active )")
    .eq("is_active", true)
    .order("sort_order");

  type Zone = {
    name: string; pincodes: string[];
    shipping_rates: { name: string; amount: number; free_above_value: number | null; delivery_estimate: string | null; is_active: boolean }[];
  };

  const list = (zones ?? []) as unknown as Zone[];
  const explicit = list.find(z => z.pincodes.includes(pincode));
  const fallback = list.find(z => z.pincodes.length === 0);
  const zone = explicit ?? fallback;

  if (!zone) {
    return { found: !!explicit, zone: "", estimate: "", charge: "Calculated at checkout" };
  }

  const rate = zone.shipping_rates.find(r => r.is_active) ?? zone.shipping_rates[0];
  const charge = !rate ? "Calculated at checkout"
    : rate.amount > 0 ? `₹${rate.amount} delivery`
    : "Free delivery";

  return {
    found: !!explicit || !!fallback,
    zone: zone.name,
    estimate: rate?.delivery_estimate ?? "Delivery estimate confirmed at checkout",
    charge: rate?.free_above_value
      ? `${charge}, free above ₹${rate.free_above_value}`
      : charge,
  };
}
