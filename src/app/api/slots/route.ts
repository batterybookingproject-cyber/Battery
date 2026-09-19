import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";

/**
 * GET /api/slots?date=YYYY-MM-DD
 *
 * Returns the booked installation slots for a given date.
 * Slots run from 10:00 to 20:00 (10 AM – 8 PM), one-hour each.
 * Each slot supports up to 2 concurrent bookings (2 delivery partners).
 *
 * Response shape:
 * { slots: Array<{ hour: number; label: string; booked: boolean; past: boolean }> }
 */

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get("date");

  // Default to today (IST)
  const today = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  );
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const date = dateParam || `${year}-${month}-${day}`;

  // Generate all 10 slots (10 AM – 8 PM)
  const ALL_SLOTS = Array.from({ length: 10 }, (_, i) => {
    const startHour = 10 + i;
    const endHour = startHour + 1;
    const fmt = (h: number) => {
      const suffix = h >= 12 ? "PM" : "AM";
      const display = h > 12 ? h - 12 : h;
      return `${display}:00 ${suffix}`;
    };
    return {
      hour: startHour,
      label: `${fmt(startHour)} – ${fmt(endHour)}`,
    };
  });

  // Get the current IST hour to block past slots for today
  const currentHourIST = today.getHours();
  const isToday = date === `${year}-${month}-${day}`;

  // If Supabase is not configured, return all slots as available
  // (past-time blocking still applies)
  if (!isSupabaseConfigured || !hasServiceRole) {
    return NextResponse.json({
      slots: ALL_SLOTS.map((s) => ({
        ...s,
        booked: false,
        past: isToday && s.hour <= currentHourIST,
      })),
    });
  }

  try {
    const admin = createServiceRoleClient();

    // Each slot can handle up to 2 concurrent bookings (2 delivery partners).
    const SLOT_CAPACITY = 2;

    // Query ALL orders that have an installation slot booked.
    // Filter out cancelled/failed in code rather than trusting .not('in')
    // which has inconsistent syntax across supabase-js versions.
    const { data: bookedOrders, error: queryError } = await admin
      .from("orders")
      .select("installation_slot, status")
      .not("installation_slot", "is", null);

    if (queryError) {
      console.error("[slots] query error:", queryError);
    }

    // Count bookings per hour for the requested date
    const bookingCounts = new Map<number, number>();
    if (bookedOrders) {
      for (const order of bookedOrders) {
        // Skip cancelled/failed orders
        const status = String((order as Record<string, unknown>).status ?? "");
        if (status === "cancelled" || status === "failed") continue;

        // installation_slot is stored as JSON: { date: "YYYY-MM-DD", hour: N }
        const slot = order.installation_slot as Record<string, unknown> | null;
        if (!slot) continue;

        const slotDate = String(slot.date ?? "");
        const slotHour = Number(slot.hour);

        if (slotDate === date && !isNaN(slotHour)) {
          bookingCounts.set(slotHour, (bookingCounts.get(slotHour) ?? 0) + 1);
        }
      }
    }

    console.log(`[slots] date=${date}, bookingCounts=`, Object.fromEntries(bookingCounts));

    return NextResponse.json({
      slots: ALL_SLOTS.map((s) => ({
        ...s,
        booked: (bookingCounts.get(s.hour) ?? 0) >= SLOT_CAPACITY,
        past: isToday && s.hour <= currentHourIST,
      })),
    });
  } catch (err) {
    console.error("[slots] unexpected error:", err);
    // On any DB error, return all available (graceful degradation)
    return NextResponse.json({
      slots: ALL_SLOTS.map((s) => ({
        ...s,
        booked: false,
        past: isToday && s.hour <= currentHourIST,
      })),
    });
  }
}
