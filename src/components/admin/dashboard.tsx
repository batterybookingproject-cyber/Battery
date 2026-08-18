import Link from "next/link";
import { AdminShell, money, shortDate } from "./shell";
import { getDashboard } from "@/lib/admin/queries";

/** Overview: today's trading, the pending queue and what is running out. */
export async function AdminDashboard() {
  const data = await getDashboard();
  const peak = Math.max(...data.revenueSeries, 1);

  const metrics: [string, string, string][] = [
    ["Revenue today", money(data.revenueToday), `${money(data.revenueMonth)} this month`],
    ["Orders today", String(data.ordersToday).padStart(2, "0"), `${data.pendingCount} awaiting action`],
    ["Average order", money(data.averageOrder), "paid orders this month"],
    ["Low stock", String(data.lowStockCount).padStart(2, "0"),
      data.lowStockCount ? "Needs attention" : "All healthy"],
  ];

  return <AdminShell title="Overview">
    <div className="metric-grid">
      {metrics.map(([label, value, meta]) => (
        <div className="metric" key={label}><span>{label}</span><b>{value}</b><small>{meta}</small></div>
      ))}
    </div>

    <div className="dashboard-grid">
      <div className="revenue-chart">
        <div className="panel-heading"><h2>Revenue, last 12 days</h2></div>
        <div className="chart-bars">
          {data.revenueSeries.map((value, i) => (
            // Minimum height keeps a zero day visible as a baseline tick.
            <i key={i} style={{ height: `${Math.max(2, (value / peak) * 100)}%` }}/>
          ))}
        </div>
      </div>

      <div className="low-stock">
        <div><h2>Low stock</h2><Link href="/admin/inventory">Manage</Link></div>
        {data.lowStock.length === 0
          ? <div><p><b>Nothing running low</b><small>All variants are above their threshold</small></p></div>
          : data.lowStock.map(item => (
              <div key={item.id}>
                <p><b>{item.title}</b><small>{item.sku}</small></p>
                <i>{item.stock} left</i>
              </div>
            ))}
      </div>
    </div>

    <div className="admin-panel dashboard-panel">
      <div className="panel-heading"><h2>Recent orders</h2><Link href="/admin/orders">View all</Link></div>
      {data.recentOrders.length === 0
        ? <p className="admin-hint">No orders yet.</p>
        : data.recentOrders.map(order => (
            <div className="admin-row" key={order.id}>
              <span>{order.order_number}</span>
              <b>{order.email}</b>
              <span>{money(order.grand_total)}</span>
              <i>{order.payment_status === "paid" ? "Paid" : order.payment_status}</i>
            </div>
          ))}
    </div>

    <div className="admin-panel dashboard-panel">
      <div className="panel-heading"><h2>Top products</h2></div>
      {data.topProducts.length === 0
        ? <p className="admin-hint">No sales recorded yet.</p>
        : <div className="data-table">
            <div className="data-row labels"><span>Product</span><span>Units</span><span>Revenue</span><span/></div>
            {data.topProducts.map(item => (
              <div className="data-row" key={item.title}>
                <span>{item.title}</span>
                <span>{item.units}</span>
                <span>{money(item.revenue)}</span>
                <span/>
              </div>
            ))}
          </div>}
    </div>
  </AdminShell>;
}
