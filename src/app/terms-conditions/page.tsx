import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms that apply when you shop with BatteryBooking.",
  alternates: { canonical: "/terms-conditions" },
};

export default function Page() {
  return <StoreShell><ContentPage page="terms-conditions" /></StoreShell>;
}
