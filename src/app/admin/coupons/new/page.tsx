import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/shell";
import { CreateCouponForm } from "@/components/admin/forms";

export const metadata: Metadata = {
  title: "New coupon",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminShell title="Coupons" actions={
    <Link href="/admin/coupons" className="button button-light">All coupons</Link>
  }>
    <div className="admin-panel">
      <div className="panel-heading"><h2>Create a new coupon</h2></div>
      <CreateCouponForm/>
    </div>
  </AdminShell>;
}
