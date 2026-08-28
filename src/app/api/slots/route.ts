import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";

/**
 * GET /api/slots?date=YYYY-MM-DD
 *
 * Returns the booked installation slots for a given date.
 * Slots run from 10:00 to 20:00 (10 AM – 8 PM), one-hour each.
 *
 * Response shape:
 * { slots: Array<{ hour: number; label: string; booked: boolean }> }
 */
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
        // Block past slots for today
        past: isToday && s.hour <= currentHourIST,
      })),
    });
  }

  try {
    const admin = createServiceRoleClient();

    // Query orders that have an installation slot booked for this date
    // and are NOT cancelled or failed
    const { data: bookedOrders } = await admin
      .from("orders")
      .select("installation_slot")
      .not("status", "in", '("cancelled","failed")')
      .not("installation_slot", "is", null);

    // Parse booked slots for the requested date
    const bookedHours = new Set<number>();
    if (bookedOrders) {
      for (const order of bookedOrders) {
        const slot = order.installation_slot as {
          date?: string;
          hour?: number;
        } | null;
        if (slot && slot.date === date && typeof slot.hour === "number") {
          bookedHours.add(slot.hour);
        }
      }
    }

    return NextResponse.json({
      slots: ALL_SLOTS.map((s) => ({
        ...s,
        booked: bookedHours.has(s.hour),
        past: isToday && s.hour <= currentHourIST,
      })),
    });
  } catch {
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
