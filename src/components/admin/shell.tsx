import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo, Eyebrow } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { rolesForAdminPath, type UserRole } from "@/lib/auth/roles";
import { ADMIN_NAV_GROUPS } from "@/lib/admin/nav";
import { signOutFromAdmin } from "@/lib/auth/actions";
import { OrderAlerts } from "@/components/admin/realtime";


function monogram(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

/**
 * Admin chrome. The sidebar only lists modules the signed-in role may open,
 * matched against the same table the middleware guards with — so the panel
 * never offers a door that will be shut in your face.
 */
export async function AdminShell({
  title, children, actions,
}: { title: string; children: ReactNode; actions?: ReactNode }) {
  const user = await getSessionUser();
  const role = (user?.profile?.role ?? null) as UserRole | null;
  const name = user?.profile?.full_name || user?.email || "BatteryBooking admin";

  // Groups keep their order, but a group whose every module is closed to
  // this role disappears rather than leaving an empty heading behind.
  const groups = ADMIN_NAV_GROUPS
    .map(group => ({
      ...group,
      items: role
        ? group.items.filter(item => rolesForAdminPath(item.href).includes(role))
        : group.items,
    }))
    .filter(group => group.items.length > 0);

  return <div className="admin-app">
    <aside className="admin-sidebar">
      <Logo/>
      <span className="admin-workspace">BATTERYBOOKING · ADMIN</span>
      <nav>
        {groups.map(group => (
          <div className="admin-nav-group" key={group.title}>
            <span className="admin-nav-title">{group.title}</span>
            {group.items.map((item, i) => (
              <Link
                className={(item.activeTitle ?? item.label) === title ? "active" : ""}
                href={item.href}
                key={item.href}
                title={item.hint}
              >
                {group.numbered && <i className="admin-nav-step">{i + 1}</i>}
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="admin-profile">
        <span>{monogram(name)}</span>
        <div><b>{name}</b><small>{(role ?? "not signed in").replace(/_/g, " ")}</small></div>
        {user && (
          <form action={signOutFromAdmin}>
            <button className="admin-signout" type="submit">Sign out</button>
          </form>
        )}
      </div>
    </aside>

    <section className="admin-content">
      <header className="admin-header">
        <div><Eyebrow>ADMIN / {title}</Eyebrow><h1>{title}</h1></div>
        <div><OrderAlerts/>{actions}<Link href="/" className="admin-avatar">{monogram(name)}</Link></div>
      </header>

      {!isSupabaseConfigured && (
        <div className="inventory-banner">
          <span><Icon name="bolt" size={16}/></span>
          <div>
            <b>Not connected to the database yet.</b>
            <p>Apply the migrations and add your Supabase keys to .env.local to see live data here.</p>
          </div>
        </div>
      )}

      {children}
    </section>
  </div>;
}

/** Shown when a module has nothing to list. */
export function AdminEmpty({ title, hint }: { title: string; hint: string }) {
  return <div className="admin-panel admin-placeholder">
    <span>◌</span>
    <h2>{title}</h2>
    <p>{hint}</p>
  </div>;
}

export const money = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—";
