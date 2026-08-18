/**
 * Every admin module, in sidebar order (documentation section 7).
 *
 * Kept as data rather than inside the shell component so the role matrix can
 * be checked against it directly.
 */
export const ADMIN_NAV: { href: string; label: string }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/returns", label: "Returns" },
  { href: "/admin/products", label: "Catalogue" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/brands", label: "Brands" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/subscribers", label: "Subscribers" },
  { href: "/admin/fitment", label: "Fitment" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/shipping", label: "Shipping" },
  { href: "/admin/tax", label: "Tax" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/staff", label: "Staff" },
  { href: "/admin/audit-log", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
];
