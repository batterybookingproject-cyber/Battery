import type { Metadata } from "next";
import { AdminCoupons } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Coupons",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminCoupons/>;
}
