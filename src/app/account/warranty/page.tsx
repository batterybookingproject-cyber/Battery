import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getMyWarranties, getRegisterableItems } from "@/lib/account/queries";
import { WarrantyWallet } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "Warranty wallet",
  description: "Register batteries and track warranty expiry.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const [warranties, registerable] = await Promise.all([getMyWarranties(), getRegisterableItems()]);
  return <StoreShell><AccountShell page="warranty"><WarrantyWallet warranties={warranties} registerable={registerable}/></AccountShell></StoreShell>;
}
