"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui";
import { PhoneLoginGate } from "@/components/account/phone-login-gate";

const money = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—";

type OrderDetailData = {
  id: string; order_number: string; status: string; payment_status: string;
  grand_total: number; subtotal: number; discount_total: number; shipping_total: number;
  tax_total: number; coupon_code: string | null; exchange_old_battery: boolean;
  placed_at: string | null; created_at: string;
  shipping_address: Record<string, string> | null;
  order_items: { id: string; title: string; sku: string; quantity: number; unit_price: number; line_total: number; warranty_months: string; products: { product_images: { url: string; alt_text: string | null; is_primary: boolean }[] } | null; }[];
  order_status_history: { from_status: string | null; to_status: string; changed_at: string }[];
  shipments: { courier_name: string; awb_number: string | null; tracking_url: string | null; shipped_at: string | null }[];
  returns: { id: string; status: string; reason: string; order_item_id: string | null }[];
  warranty_registrations: { id: string; order_item_id: string; expires_at: string }[];
};

function primaryImage(images?: { url: string; alt_text: string | null; is_primary: boolean }[] | null) {
  if (!images?.length) return null;
  return (images.find(i => i.is_primary) ?? images[0])?.url ?? null;
}

export function OrderDetailClient({ orderNumber }: { orderNumber: string }) {
  return (
    <>
      <div className="breadcrumb">
        <Link href="/">Home</Link><i>/</i>
        <Link href="/account">My account</Link><i>/</i>
        <span>Order {orderNumber}</span>
      </div>
      <PhoneLoginGate>
        {(phone) => <OrderDetailView phone={phone} orderNumber={orderNumber} />}
      </PhoneLoginGate>
    </>
  );
}

function OrderDetailView({ phone, orderNumber }: { phone: string; orderNumber: string }) {
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      try {
        const res = await fetch("/api/account/orders/detail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, orderNumber }),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error ?? "Failed to load order"); return; }
        if (!data.order) { setError("Order not found"); return; }
        setOrder(data.order);
      } catch {
        setError("Could not load order details.");
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [phone, orderNumber]);

  if (loading) return <p className="admin-hint" style={{ padding: "40px 0" }}>Loading order details…</p>;
  if (error) return <p className="auth-alert auth-alert-error">{error}</p>;
  if (!order) return null;

  const registered = new Set(order.warranty_registrations.map(w => w.order_item_id));
  const history = order.order_status_history.slice().sort((a, b) => a.changed_at.localeCompare(b.changed_at));
  const address = order.shipping_address ?? {};

  return (
    <div style={{ marginTop: 24 }}>
      <h1 style={{ marginBottom: 28 }}>Order {order.order_number}</h1>
      <div className="order-detail-head">
        <div>
          <span>{longDate(order.placed_at ?? order.created_at)}</span>
          <b>{order.status}</b> · {order.payment_status}
        </div>
      </div>

      <div className="account-panel">
        <h2>Items</h2>
        {order.order_items.map(item => {
          const thumb = primaryImage(item.products?.product_images);
          return (
            <div className="cart-item" key={item.id} style={{ gridTemplateColumns: "65px 1fr auto" }}>
              <div style={{ width: 61, height: 61, borderRadius: 9, background: "#dfeecd", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {thumb ? <img src={thumb} alt={item.title} loading="lazy" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} /> : <span>📦</span>}
              </div>
              <div>
                <small>{item.sku}</small>
                <h3>{item.title}</h3>
                <p>
                  {item.quantity} × {money(item.unit_price)}
                  {item.warranty_months && parseInt(item.warranty_months, 10) > 0 && ` · ${item.warranty_months} warranty`}
                  {registered.has(item.id) && " · warranty registered"}
                </p>
              </div>
              <strong>{money(item.line_total)}</strong>
            </div>
          );
        })}

        <div className="order-totals">
          <div><span>Subtotal</span><b>{money(order.subtotal)}</b></div>
          {order.discount_total > 0 && (
            <div><span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</span><b>− {money(order.discount_total)}</b></div>
          )}
          <div><span>Delivery</span><b>{order.shipping_total > 0 ? money(order.shipping_total) : "Free"}</b></div>
          <div><span>Old battery exchange</span><b>{order.exchange_old_battery ? "Yes" : "No"}</b></div>
          <div className="total-line"><span>Total</span><strong>{money(order.grand_total)}</strong></div>
          <small>Inclusive of GST ({money(order.tax_total)})</small>
        </div>
      </div>

      <div className="account-panel">
        <h2>Progress</h2>
        <ol className="status-timeline">
          {history.map((entry, i) => (
            <li key={i} className={i === history.length - 1 ? "current" : ""}>
              <b>{entry.to_status}</b><span>{longDate(entry.changed_at)}</span>
            </li>
          ))}
        </ol>
        {order.shipments.length > 0 && (
          <p className="admin-hint">
            {order.shipments.map((s, i) => (
              <span key={i}>
                Out for delivery{s.shipped_at ? ` on ${longDate(s.shipped_at)}` : ""} · our team will deliver and install it.
              </span>
            ))}
          </p>
        )}
      </div>

      {address.name && (
        <div className="account-panel">
          <h2>Delivery address</h2>
          <p className="admin-hint">{address.name}<br/>{address.line1}{address.line2 ? <><br/>{address.line2}</> : null}<br/>{address.city}, {address.state} {address.pincode}</p>
        </div>
      )}

      <div className="account-panel" style={{ marginTop: 14 }}>
        <Link href="/account" style={{ color: "#2456b8", fontWeight: 800, fontSize: 12 }}>
          ← Back to My Account
        </Link>
      </div>
    </div>
  );
}