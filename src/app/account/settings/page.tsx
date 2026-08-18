import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { AccountShell } from "@/components/account/shell";
import { Empty } from "@/components/account/pages";

export const metadata: Metadata = {
  title: "Account settings",
  description: "Manage your profile, password and email preferences.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <StoreShell>
      <AccountShell page="settings">
        <Empty
          title="Profile settings"
          hint="Name, phone, password change and email preferences are still to be built. Password reset works today from the sign-in page."
          cta={{ label: "Reset your password", href: "/forgot-password" }}
        />
      </AccountShell>
    </StoreShell>
  );
}
