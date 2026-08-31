"use server";

import { redirect } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function trackOrderAction(formData: FormData) {
  const orderNumber = formData.get("orderNumber")?.toString().trim();
  const email = formData.get("email")?.toString().trim().toLowerCase();

  if (!orderNumber || !email) {
    redirect("/track-order?error=missing_fields");
  }

  const supabase = createServiceRoleClient();

  // Look up the order
  const { data: order, error } = await supabase
    .from("orders")
    .select("order_number")
    .ilike("order_number", orderNumber)
    .ilike("email", email)
    .single();

  if (error || !order) {
    redirect("/track-order?error=not_found");
  }

  // Redirect to the new secure tracking page
  redirect(`/track-order/${order.order_number}?email=${encodeURIComponent(email)}`);
}
