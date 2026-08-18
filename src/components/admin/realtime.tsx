"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { toast } from "@/components/chrome/toast";
import { Icon } from "@/components/ui";

/**
 * Live new-order alerts in the admin panel (documentation section 9,
 * "Real-time new-order notifications ... via Supabase Realtime").
 *
 * Subscribes to inserts on public.orders. The payload arrives through the same
 * RLS as a query, so only staff receive it.
 *
 * Realtime must be enabled for the table in the Supabase dashboard
 * (Database > Replication) or this simply never fires.
 */
export function OrderAlerts() {
  const router = useRouter();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const supabase = createClient();
    const channel = supabase
      .channel("admin-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        payload => {
          const order = payload.new as { order_number?: string; grand_total?: number };
          const amount = typeof order.grand_total === "number"
            ? order.grand_total.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })
            : "";
          toast(`New order ${order.order_number ?? ""} ${amount}`.trim());
          // Refresh the server components so the dashboard figures move too.
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: "payment_status=eq.paid" },
        payload => {
          const order = payload.new as { order_number?: string };
          toast(`Payment received for ${order.order_number ?? "an order"}`);
          router.refresh();
        },
      )
      .subscribe(status => setConnected(status === "SUBSCRIBED"));

    return () => { supabase.removeChannel(channel); };
  }, [router]);

  if (!isSupabaseConfigured) return null;

  return (
    <span className={`realtime-pill${connected ? " live" : ""}`} title={connected ? "Listening for new orders" : "Not connected to realtime"}>
      <Icon name="bolt" size={12}/> {connected ? "Live" : "Offline"}
    </span>
  );
}
