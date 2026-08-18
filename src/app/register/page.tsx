import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AuthPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a Voltloop account to track orders and warranties.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AuthPage page="register" /></StoreShell>;
}
