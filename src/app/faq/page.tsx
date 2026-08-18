import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Help centre",
  description: "Quick answers about fit, installation, exchange and payments.",
  alternates: { canonical: "/faq" },
};

export default function Page() {
  return <StoreShell><ContentPage page="faq" /></StoreShell>;
}
