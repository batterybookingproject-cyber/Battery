import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { HomePage } from "@/components/pages";

export const metadata: Metadata = {
  title: "BatteryBooking | Batteries, delivered in Bengaluru",
  description: "Genuine car, inverter, two-wheeler and solar batteries with clear prices, doorstep delivery, free installation and old battery exchange.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <StoreShell><HomePage /></StoreShell>;
}
