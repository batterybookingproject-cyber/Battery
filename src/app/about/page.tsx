import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "About BatteryBooking",
  description: "The dependable way to buy a battery in Bengaluru.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <StoreShell><ContentPage page="about" /></StoreShell>;
}
