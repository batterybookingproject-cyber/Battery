import type { Metadata } from "next";
import { AdminPending } from "@/components/admin/modules";

export const metadata: Metadata = {
  title: "Content",
  description: "Voltloop back office.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPending title="Content" note="Banners, CMS pages and FAQs have tables and RLS policies. The editing surface is still to be built."/>;
}
