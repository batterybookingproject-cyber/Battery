/**
 * GA4 e-commerce events (documentation sections 4.2 and 17).
 *
 * Every call is a no-op until the visitor has accepted analytics cookies and
 * the measurement id is configured, so nothing here fires without consent.
 */

export const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";

type GtagArgs = [command: string, ...rest: unknown[]];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArgs) => void;
  }
}

const CONSENT_KEY = "vl_cookie_consent";

export function analyticsAllowed(): boolean {
  if (typeof window === "undefined" || !measurementId) return false;
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

function send(event: string, params: Record<string, unknown>): void {
  if (!analyticsAllowed() || typeof window.gtag !== "function") return;
  window.gtag("event", event, params);
}

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  price?: number;
  quantity?: number;
};

export const trackViewItem = (item: AnalyticsItem) =>
  send("view_item", { currency: "INR", value: item.price ?? 0, items: [item] });

export const trackAddToCart = (item: AnalyticsItem) =>
  send("add_to_cart", { currency: "INR", value: (item.price ?? 0) * (item.quantity ?? 1), items: [item] });

export const trackBeginCheckout = (value: number, items: AnalyticsItem[]) =>
  send("begin_checkout", { currency: "INR", value, items });

export const trackPurchase = (orderNumber: string, value: number, items: AnalyticsItem[]) =>
  send("purchase", { transaction_id: orderNumber, currency: "INR", value, items });

export const trackSearch = (term: string) => send("search", { search_term: term });

export const trackViewItemList = (listName: string, items: AnalyticsItem[]) =>
  send("view_item_list", { item_list_name: listName, items });
