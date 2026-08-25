import type { Enums } from "@/types/database";

export type UserRole = Enums<"user_role">;

/** Everyone who is not a plain customer (documentation section 12.2). */
export const STAFF_ROLES: UserRole[] = [
  "customer",
  "support",
  "order_processor",
  "catalogue_editor",
  "manager",
  "super_admin",
];

export const CATALOGUE_ROLES: UserRole[] = ["customer", "catalogue_editor", "manager", "super_admin"];
export const ORDER_ROLES: UserRole[] = ["customer", "order_processor", "manager", "super_admin"];
export const ADMIN_ROLES: UserRole[] = ["customer", "manager", "super_admin"];

export const isStaff = (role: UserRole | null | undefined) =>
  !!role && STAFF_ROLES.includes(role);

/**
 * Which admin modules each role may open. Mirrors the SQL policies in
 * supabase/migrations/0008_rls_policies.sql — the database is the real gate,
 * this only decides what the UI lets you navigate to.
 */
export const ADMIN_MODULE_ROLES: Record<string, UserRole[]> = {
  "/admin": STAFF_ROLES,
  // Orders and returns: order processors plus support (read) and management.
  "/admin/orders": ORDER_ROLES.concat("support"),
  "/admin/returns": ORDER_ROLES.concat("support"),
  // Catalogue-shaped modules.
  "/admin/products": CATALOGUE_ROLES,
  "/admin/inventory": CATALOGUE_ROLES,
  "/admin/fitment": CATALOGUE_ROLES,
  "/admin/content": CATALOGUE_ROLES,
  "/admin/categories": CATALOGUE_ROLES,
  "/admin/brands": CATALOGUE_ROLES,
  // Money-shaped configuration is manager and above.
  "/admin/shipping": ADMIN_ROLES,
  "/admin/tax": ADMIN_ROLES,
  // Customer-facing support work.
  "/admin/customers": STAFF_ROLES,
  "/admin/reviews": ["support", "manager", "super_admin"],
  "/admin/enquiries": ["support", "manager", "super_admin"],
  "/admin/subscribers": ["support", "manager", "super_admin"],
  // Commercial and financial.
  "/admin/coupons": ADMIN_ROLES,
  "/admin/reports": ADMIN_ROLES,
  "/admin/audit-log": ADMIN_ROLES,
  // Super admin only.
  "/admin/staff": ["super_admin"],
  "/admin/settings": ["super_admin"],
};

/** Longest-prefix match, so /admin/orders/123 inherits /admin/orders. */
export function rolesForAdminPath(pathname: string): UserRole[] {
  const match = Object.keys(ADMIN_MODULE_ROLES)
    .filter(route => pathname === route || pathname.startsWith(route + "/"))
    .sort((a, b) => b.length - a.length)[0];
  return match ? ADMIN_MODULE_ROLES[match] : STAFF_ROLES;
}

/** Routes that require any signed-in user. */
export const PROTECTED_PREFIXES = ["/account"];

/** Routes only reachable while signed out. */
export const GUEST_ONLY_PATHS = ["/login", "/register", "/forgot-password"];

export const requiresAuth = (pathname: string) =>
  PROTECTED_PREFIXES.some(p => pathname === p || pathname.startsWith(p + "/"));

/**
 * The back-office sign-in screen. It lives under /admin so it inherits the
 * admin chrome, but it must stay reachable while signed out — otherwise the
 * guard below would redirect it to itself forever.
 */
export const ADMIN_LOGIN_PATH = "/admin/login";

export const isAdminPath = (pathname: string) =>
  pathname !== ADMIN_LOGIN_PATH &&
  (pathname === "/admin" || pathname.startsWith("/admin/"));

export const isGuestOnly = (pathname: string) => GUEST_ONLY_PATHS.includes(pathname);
