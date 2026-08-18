import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AuthPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your Voltloop account password.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StoreShell><AuthPage page="forgot-password" /></StoreShell>;
}
