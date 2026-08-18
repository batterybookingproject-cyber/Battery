import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voltloop | Batteries, delivered in Bengaluru",
  description: "Stage 1 UI for a Bengaluru battery ecommerce store.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
