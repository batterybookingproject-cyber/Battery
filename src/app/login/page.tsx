import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AuthPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your Voltloop account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AuthPage page="login" /></StoreShell>;
}
