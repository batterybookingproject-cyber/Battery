import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Warranty wallet",
  description: "Register batteries and track warranty expiry.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="warranty" /></StoreShell>;
}
