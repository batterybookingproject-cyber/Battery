import { NextResponse } from "next/server";
import { getAdminProducts } from "@/lib/admin/queries";
import { toCsv } from "@/lib/admin/reports";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES } from "@/lib/auth/roles";

/**
 * Catalogue CSV export (documentation section 7, module 6).
 *
 * Re-checks the role: a download URL is exactly the kind of thing that gets
 * pasted into a chat window.
 */
export async function GET() {
  const user = await getSessionUser();
  const role = user?.profile?.role;
  if (!role || !CATALOGUE_ROLES.includes(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const products = await getAdminProducts({ limit: 1000 });

  const csv = toCsv(
    ["Title", "SKU", "Slug", "Brand", "Category", "Price", "Status", "Featured", "Stock"],
    products.map(p => [
      p.title, p.sku, p.slug,
      p.brands?.name ?? "", p.categories?.name ?? "",
      p.price.toFixed(2), p.status, p.is_featured ? "yes" : "no",
      p.product_variants.reduce((n, v) => n + v.stock_quantity, 0),
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="batterybooking-catalogue.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
