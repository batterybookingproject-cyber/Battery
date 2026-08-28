import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPageClient } from "./client";

export const metadata: Metadata = {
  title: "My account",
  description: "Verify your phone to view orders, warranties and more.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <StoreShell>
      <AccountPageClient />
    </StoreShell>
  );
}
