import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Address book",
  description: "Saved delivery and billing addresses.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="addresses" /></StoreShell>;
}
