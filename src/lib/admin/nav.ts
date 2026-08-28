/**
 * Every admin module, grouped in the order the store is actually built
 * (documentation section 7).
 *
 * Kept as data rather than inside the shell component so the role matrix can
 * be checked against it directly.
 *
 * The first group is a dependency chain, not a menu: each step fills in a
 * dropdown the next step needs, and doing them out of order leaves the product
 * form offering nothing to choose. Those steps are numbered for that reason —
 * the remaining groups are ordinary navigation and are deliberately not.
 */
export type AdminNavItem = {
  href: string;
  label: string;
  hint?: string;
  /** The page title this item highlights for, when it differs from the label. */
  activeTitle?: string;
};
export type AdminNavGroup = { title: string; numbered?: boolean; items: AdminNavItem[] };

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    title: "Set up in this order",
    numbered: true,
    items: [
      { href: "/admin/tax", label: "Tax classes", activeTitle: "Tax", hint: "GST rates products point at" },
      { href: "/admin/categories", label: "Categories", hint: "the shelves products sit on" },
      { href: "/admin/brands", label: "Brands", hint: "who makes what you sell" },
      { href: "/admin/products", label: "Create product", activeTitle: "Catalogue", hint: "specs and images live inside each product" },
      { href: "/admin/fitment", label: "Vehicles / fitment", activeTitle: "Fitment", hint: "what the battery finder matches on" },
    ],
  },
  {
    title: "Every day",
    items: [
      { href: "/admin", label: "Overview" },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/returns", label: "Returns" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/enquiries", label: "Enquiries" },
      { href: "/admin/reviews", label: "Reviews" },
    ],
  },
  {
    title: "Customers and offers",
    items: [
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/coupons", label: "Coupons" },
      { href: "/admin/subscribers", label: "Subscribers" },
      { href: "/admin/content", label: "Content" },
    ],
  },
  {
    title: "Store settings",
    items: [
      { href: "/admin/pincodes", label: "Pincodes", hint: "areas you deliver to" },
      { href: "/admin/shipping", label: "Shipping" },
      { href: "/admin/reports", label: "Reports" },
      { href: "/admin/staff", label: "Staff" },
      { href: "/admin/audit-log", label: "Audit log" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
];

/** Flat list, for anything that just needs every module once. */
export const ADMIN_NAV: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap(group => group.items);
