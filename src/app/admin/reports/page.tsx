import type { Metadata } from "next";
import { AdminReports } from "@/components/admin/reports";
import type { ReportRange } from "@/lib/admin/reports";

export const metadata: Metadata = {
  title: "Reports",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range } = await searchParams;
  return <AdminReports range={(range as ReportRange) ?? "30d"}/>;
}
