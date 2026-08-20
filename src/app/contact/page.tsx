import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { ContentPage } from "@/components/pages";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Reach the BatteryBooking power desk for advice, orders or warranty help.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <StoreShell><ContentPage page="contact" /></StoreShell>;
}
