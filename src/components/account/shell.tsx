import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Eyebrow, Breadcrumb } from "@/components/ui";
import { getSessionUser } from "@/lib/auth/session";
import { signOut } from "@/lib/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const ACCOUNT_NAV: { key: string; href: string; label: string }[] = [
  { key: "overview", href: "/account", label: "Your power, at a glance" },
  { key: "orders", href: "/account/orders", label: "My orders" },
  { key: "warranty", href: "/account/warranty", label: "Warranty wallet" },
  { key: "addresses", href: "/account/addresses", label: "Saved addresses" },
  { key: "wishlist", href: "/account/wishlist", label: "Wishlist" },
  { key: "reviews", href: "/account/reviews", label: "My reviews" },
  { key: "settings", href: "/account/settings", label: "Account settings" },
];

/** Account chrome: sidebar, identity and sign out. */
export async function AccountShell({
  page, title, children,
}: { page: string; title?: string; children: ReactNode }) {
  const user = await getSessionUser();
  const heading = title ?? ACCOUNT_NAV.find(n => n.key === page)?.label ?? "My account";

  const name = user?.profile?.full_name || user?.email || "Arjun Jain";
  const email = user?.email || (isSupabaseConfigured ? "" : "arjun@voltloop.in");
  const monogram = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  return <main className="account-page">
    <Breadcrumb items={["My account", heading]}/>
    <div className="account-layout">
      <aside className="account-nav">
        <div className="account-person">
          <span>{monogram}</span>
          <div><b>{name}</b><small>{email}</small></div>
        </div>
        {ACCOUNT_NAV.map(item => (
          <Link className={page === item.key ? "active" : ""} href={item.href} key={item.key}>
            {item.label}<Icon name="arrow" size={14}/>
          </Link>
        ))}
        {user && <form action={signOut}><button className="signout">Sign out</button></form>}
      </aside>

      <section className="account-content">
        <Eyebrow>MY VOLTLOOP</Eyebrow>
        <h1>{heading}</h1>
        {children}
      </section>
    </div>
  </main>;
}
