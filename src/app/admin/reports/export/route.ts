import { NextResponse, type NextRequest } from "next/server";
import { getReport, toCsv, type ReportRange } from "@/lib/admin/reports";
import { getSessionUser } from "@/lib/auth/session";
import { ADMIN_ROLES } from "@/lib/auth/roles";

/**
 * CSV export of the sales report (documentation section 7, module 24).
 *
 * Middleware already guards /admin, but a download endpoint is worth checking
 * again — it is the kind of URL that gets pasted around.
 */
export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  const role = user?.profile?.role;
  if (!role || !ADMIN_ROLES.includes(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const range = (new URL(request.url).searchParams.get("range") ?? "30d") as ReportRange;
  const report = await getReport(range);

  const csv = [
    toCsv(["Summary", "Value"], [
      ["Period", range],
      ["Orders", report.orderCount],
      ["Revenue", report.revenue.toFixed(2)],
      ["Average order", report.averageOrder.toFixed(2)],
      ["GST collected", report.taxCollected.toFixed(2)],
      ["Discounts given", report.discountGiven.toFixed(2)],
      ["Delivery collected", report.shippingCollected.toFixed(2)],
    ]),
    "",
    toCsv(["Date", "Orders", "Revenue"],
      report.byDay.map(d => [d.date, d.orders, d.revenue.toFixed(2)])),
    "",
    toCsv(["Category", "Units", "Revenue"],
      report.byCategory.map(c => [c.name, c.units, c.revenue.toFixed(2)])),
    "",
    toCsv(["Brand", "Units", "Revenue"],
      report.byBrand.map(b => [b.name, b.units, b.revenue.toFixed(2)])),
    "",
    toCsv(["Product", "SKU", "Units", "Revenue"],
      report.byProduct.map(p => [p.title, p.sku, p.units, p.revenue.toFixed(2)])),
    "",
    toCsv(["Coupon", "Uses", "Discount"],
      report.byCoupon.map(c => [c.code, c.uses, c.discount.toFixed(2)])),
  ].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="batterybooking-report-${range}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
