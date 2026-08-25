import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { HomePage } from "@/components/pages";

export const metadata: Metadata = {
  title: "BatteryBooking | Buy Car & Inverter Batteries Online in Bengaluru",
  description: "Bengaluru's top rated battery store. Genuine car, inverter, two-wheeler and solar batteries with clear prices, free doorstep delivery in 2 hours, expert installation and old battery exchange.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <StoreShell><HomePage /></StoreShell>;
}
