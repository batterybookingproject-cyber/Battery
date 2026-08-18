import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { getMyAddresses } from "@/lib/account/queries";
import { AddressBook } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "Address book",
  description: "Saved delivery and billing addresses.",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const addresses = await getMyAddresses();
  return <StoreShell><AccountShell page="addresses"><AddressBook addresses={addresses}/></AccountShell></StoreShell>;
}
