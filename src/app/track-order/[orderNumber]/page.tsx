import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StoreShell } from "@/components/store-shell";
import { Breadcrumb } from "@/components/ui";
import { OrderDetail } from "@/components/account/pages";
import { createServiceRoleClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Status of your BatteryBooking order.",
  robots: { index: false, follow: false },
};

export default async function Page({ 
  params,
  searchParams 
}: { 
  params: Promise<{ orderNumber: string }>,
  searchParams: Promise<{ email?: string }>
}) {
  const { orderNumber } = await params;
  const { email } = await searchParams;

  if (!email) {
    redirect("/track-order");
  }

  const supabase = createServiceRoleClient();
  const { data: orderData } = await supabase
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
    .eq("order_number", orderNumber)
    .ilike("email", email)
    .single();

  if (!orderData) {
    notFound();
  }

  // Warranty rows are keyed by order item, so fetch them alongside.
  const itemIds = (orderData.order_items ?? []).map((i: any) => i.id);
  const { data: warranties } = itemIds.length
    ? await supabase.from("warranty_registrations")
        .select("id, order_item_id, expires_at").in("order_item_id", itemIds)
    : { data: [] };

  const order = { ...orderData, warranty_registrations: warranties ?? [] } as any;

  // We reuse the OrderDetail component from the account section.
  return (
    <StoreShell>
      <main className="simple-page">
        <Breadcrumb items={["Track order", order.order_number]}/>
        <div style={{ maxWidth: 800, margin: "0 auto", textAlign: "left" }}>
          <OrderDetail order={order}/>
        </div>
      </main>
    </StoreShell>
  );
}
