import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AdminPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Customers",
  description: "Customer directory.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell admin><AdminPage page="customers" /></StoreShell>;
}
