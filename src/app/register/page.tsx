import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AuthPage } from "@/components/auth-page";
import { enabledProviders } from "@/lib/auth/providers";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a BatteryBooking account to track orders and warranties.",
  robots: { index: false, follow: false },
};

const NOTICES: Record<string, string> = {
  unconfigured: "Accounts are not connected yet. Add your Supabase keys to .env.local to enable sign in.",
  oauth: "Google sign-in did not complete. Please try again.",
  link: "That link has expired or was already used. Request a new one.",
  blocked: "This account has been suspended. Contact the power desk for help.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "", error } = await searchParams;
  const providers = await enabledProviders();
  return <StoreShell><AuthPage page="register" next={next} notice={error ? NOTICES[error] ?? "" : ""} googleEnabled={providers.google}/></StoreShell>;
}
