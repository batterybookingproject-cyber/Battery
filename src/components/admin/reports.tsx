import Link from "next/link";
import { AdminShell, AdminEmpty, money } from "./shell";
import { getReport, RANGE_LABELS, type ReportRange } from "@/lib/admin/reports";

const RANGES = Object.keys(RANGE_LABELS) as ReportRange[];

function Breakdown({ title, rows }: { title: string; rows: { name: string; units: number; revenue: number }[] }) {
  return (
    <div className="admin-panel">
      <div className="panel-heading"><h2>{title}</h2></div>
      <div className="data-table">
        <div className="data-row labels"><span>Name</span><span>Units</span><span>Revenue</span><span>Share</span></div>
        {rows.map(row => {
          const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
          return (
            <div className="data-row" key={row.name}>
              <span>{row.name}</span><span>{row.units}</span><span>{money(row.revenue)}</span>
              <span>{Math.round((row.revenue / total) * 100)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export async function AdminReports({ range = "30d" }: { range?: ReportRange }) {
  const safeRange = RANGES.includes(range) ? range : "30d";
  const report = await getReport(safeRange);
  const peak = Math.max(...report.byDay.map(d => d.revenue), 1);

  return <AdminShell
    title="Reports"
    actions={<Link className="button button-light" href={`/admin/reports/export?range=${safeRange}`}>Export CSV</Link>}
  >
    <form className="table-controls" action="/admin/reports" method="get">
      <select name="range" defaultValue={safeRange} aria-label="Reporting period">
        {RANGES.map(r => <option key={r} value={r}>{RANGE_LABELS[r]}</option>)}
      </select>
      <button className="button button-light">Apply</button>
    </form>

    <div className="metric-grid">
      {([
        ["Revenue", money(report.revenue), RANGE_LABELS[safeRange]],
        ["Orders", String(report.orderCount), `avg ${money(report.averageOrder)}`],
        ["GST collected", money(report.taxCollected), "included in revenue"],
        ["Discounts given", money(report.discountGiven), `delivery ${money(report.shippingCollected)}`],
      ] as [string, string, string][]).map(([label, value, meta]) => (
        <div className="metric" key={label}><span>{label}</span><b>{value}</b><small>{meta}</small></div>
      ))}
    </div>

    {report.orderCount === 0 ? (
      <AdminEmpty title="No paid orders in this period" hint="Pick a longer range, or wait for the first sale."/>
    ) : <>
      <div className="revenue-chart">
        <div className="panel-heading"><h2>Revenue by day</h2></div>
        <div className="chart-bars">
          {report.byDay.map(d => (
            <i key={d.date} style={{ height: `${Math.max(2, (d.revenue / peak) * 100)}%` }}/>
          ))}
        </div>
      </div>

      <Breakdown title="By category" rows={report.byCategory}/>
      <Breakdown title="By brand" rows={report.byBrand}/>

      <div className="admin-panel">
        <div className="panel-heading"><h2>Top products</h2></div>
        <div className="data-table">
          <div className="data-row labels"><span>Product</span><span>SKU</span><span>Units</span><span>Revenue</span></div>
          {report.byProduct.map(p => (
            <div className="data-row" key={p.sku}>
              <span>{p.title}</span><span>{p.sku}</span><span>{p.units}</span><span>{money(p.revenue)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-panel">
        <div className="panel-heading"><h2>Coupon usage</h2></div>
        {report.byCoupon.length === 0 ? <p className="admin-hint">No coupons redeemed in this period.</p> : (
          <div className="data-table">
            <div className="data-row labels"><span>Code</span><span>Uses</span><span>Discount given</span><span/></div>
            {report.byCoupon.map(c => (
              <div className="data-row" key={c.code}>
                <span>{c.code}</span><span>{c.uses}</span><span>{money(c.discount)}</span><span/>
              </div>
            ))}
          </div>
        )}
      </div>
    </>}
  </AdminShell>;
}
