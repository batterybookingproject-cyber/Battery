import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Account settings",
  description: "Manage your profile, password and email preferences.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AccountPage page="settings" /></StoreShell>;
}
