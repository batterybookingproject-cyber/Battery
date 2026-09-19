"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui";
import { PhoneLoginGate } from "@/components/account/phone-login-gate";

type OrderItem = {
  id: string;
  title: string;
  quantity: number;
  line_total: number;
  products: { product_images: { url: string; alt_text: string | null; is_primary: boolean }[] } | null;
};

type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  grand_total: number;
  placed_at: string | null;
  created_at: string;
  order_items: OrderItem[];
};

type Stats = {
  totalOrders: number;
  ordersThisYear: number;
  activeWarranties: number;
};

const money = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—";

function primaryImage(items: OrderItem[]) {
  const images = items[0]?.products?.product_images ?? [];
  const primary = images.find(i => i.is_primary) ?? images[0];
  return primary?.url ?? null;
}

export function AccountPageClient() {
  return (
    <main className="account-page">
      <div className="breadcrumb">
        <Link href="/">Home</Link><i>/</i><span>My account</span>
      </div>

      <PhoneLoginGate>
        {(phone) => <AccountDashboard phone={phone} />}
      </PhoneLoginGate>
    </main>
  );
}

function AccountDashboard({ phone }: { phone: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats>({ totalOrders: 0, ordersThisYear: 0, activeWarranties: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/account/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setOrders(data.orders ?? []);
      setStats(data.stats ?? { totalOrders: 0, ordersThisYear: 0, activeWarranties: 0 });
    } catch {
      setError("Could not load your orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [phone]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  return (
    <div style={{ marginTop: 24 }}>
      <div className="eyebrow"><i></i> MY BATTERYBOOKING</div>
      <h1 style={{ marginTop: 12, marginBottom: 28 }}>My account</h1>

      {/* Stats */}
      <div className="account-stats">
        <div>
          <span>Total orders</span>
          <b>{String(stats.totalOrders).padStart(2, "0")}</b>
          <small>{stats.totalOrders > 0 ? "View below" : "No orders yet"}</small>
        </div>
        <div>
          <span>Orders this year</span>
          <b>{String(stats.ordersThisYear).padStart(2, "0")}</b>
          <small>{stats.ordersThisYear > 0 ? "Keep going!" : "Start shopping"}</small>
        </div>
        <div>
          <span>Active warranties</span>
          <b>{String(stats.activeWarranties).padStart(2, "0")}</b>
          <small>{stats.activeWarranties > 0 ? "All protected" : "None registered"}</small>
        </div>
      </div>

      {/* Orders */}
      <div className="account-panel" style={{ marginTop: 20 }}>
        <h2>Your orders</h2>

        {loading && <p className="admin-hint">Loading your orders…</p>}
        {error && <p className="auth-alert auth-alert-error">{error}</p>}

        {!loading && !error && orders.length === 0 && (
          <div className="account-empty">
            <span>⌁</span>
            <h2>No orders yet</h2>
            <p>Once you order a battery it will appear here with its delivery status and warranty.</p>
            <Link className="button button-dark" href="/battery-finder">Find your battery <Icon name="arrow"/></Link>
          </div>
        )}

        {!loading && orders.length > 0 && (
          <div className="order-list">
            {orders.map(order => {
              const thumb = primaryImage(order.order_items);
              return (
                <Link className="account-order" key={order.id} href={`/account/orders/${order.order_number}`}>
                  <div className={thumb ? "order-thumb has-photo" : "order-thumb"}>
                    {thumb
                      ? <img className="product-photo" src={thumb} alt={order.order_items[0]?.title ?? "Order"} loading="lazy"/>
                      : <span style={{ fontSize: 24, color: "#9aa59d" }}>📦</span>}
                  </div>
                  <div>
                    <span>{order.order_number} · {longDate(order.placed_at ?? order.created_at)}</span>
                    <b>{order.order_items[0]?.title ?? "Order"}</b>
                    {order.order_items.length > 1 && <p>+{order.order_items.length - 1} more</p>}
                  </div>
                  <div className="status-cell">
                    <b>{money(order.grand_total)}</b>
                    <span className={order.status === "delivered" ? "status-success" : ""}>{order.status}</span>
                  </div>
                  <Icon name="chevron" size={16}/>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="account-panel" style={{ marginTop: 14 }}>
        <h2>Need help?</h2>
        <p className="admin-hint">
          <Link href="/track" style={{ color: "#2456b8", fontWeight: 800 }}>Track an order</Link> ·{" "}
          <Link href="/contact" style={{ color: "#2456b8", fontWeight: 800 }}>Contact support</Link> ·{" "}
          <Link href="/faq" style={{ color: "#2456b8", fontWeight: 800 }}>FAQs</Link>
        </p>
      </div>
    </div>
  );
}
