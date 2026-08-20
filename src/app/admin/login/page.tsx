import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { AdminLoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "BatteryBooking back office.",
  robots: { index: false, follow: false },
};

const NOTICES: Record<string, string> = {
  forbidden: "That account does not have access to the back office.",
  unconfigured:
    "The database is not connected yet. Add your Supabase keys to .env.local, then sign in.",
  signedout: "You have been signed out.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next = "", error } = await searchParams;

  return (
    <div className="admin-login">
      <div>
        <Logo/>
        <h1>Back <em>office</em></h1>
        <p>
          Catalogue, orders, fitment and stock for the BatteryBooking storefront.
          Staff accounts only — customers sign in from the main site.
        </p>
      </div>

      <AdminLoginForm next={next} notice={error ? NOTICES[error] ?? "" : ""}/>
    </div>
  );
}
