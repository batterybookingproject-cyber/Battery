/**
 * Order pricing (documentation section 13.3).
 *
 * Catalogue prices are GST-inclusive, so the grand total is
 * `subtotal - discount + shipping` and the tax figure is the component
 * extracted out of that, not something added on top.
 *
 * Everything here is pure so it can be unit tested without a database.
 */

export type PricedLine = {
  variantId: string;
  productId: string | null;
  title: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  taxRate: number;      // percent, e.g. 28
  coreCharge: number;
  isHazmat: boolean;
  lineTotal: number;
};

export type CouponRule = {
  code: string;
  type: "percentage" | "fixed" | "free_shipping";
  value: number;
  minOrderValue: number;
  maxDiscount: number | null;
};

export type ShippingRule = {
  amount: number;
  freeAboveValue: number | null;
  hazmatSurcharge: number;
};

export type OrderTotals = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;
  couponCode: string | null;
  couponError: string | null;
};

/** Money is rounded to paise at every step so totals cannot drift. */
export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Razorpay works in the smallest currency unit. */
export const toPaise = (rupees: number) => Math.round(rupees * 100);

/**
 * A line's total, including the core charge unless an old battery is coming
 * back. The charge stays on the line either way so the saving can be shown;
 * only its contribution to the total changes.
 */
export function priceLine(
  line: Omit<PricedLine, "lineTotal">,
  exchangeOldBattery = false,
): PricedLine {
  const core = exchangeOldBattery ? 0 : line.coreCharge;
  return { ...line, lineTotal: round2((line.unitPrice + core) * line.quantity) };
}

/** What the customer saves by returning old batteries, for display. */
export function exchangeSavings(lines: PricedLine[]): number {
  return round2(lines.reduce((sum, line) => sum + line.coreCharge * line.quantity, 0));
}

export function subtotalOf(lines: PricedLine[]): number {
  return round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
}

/**
 * Discount for a coupon, or an explanation of why it does not apply.
 * A free-shipping coupon returns zero here; it is handled in the shipping step.
 */
export function applyCoupon(subtotal: number, coupon: CouponRule | null): { discount: number; error: string | null } {
  if (!coupon) return { discount: 0, error: null };

  if (subtotal < coupon.minOrderValue) {
    return { discount: 0, error: `Spend at least ₹${coupon.minOrderValue} to use ${coupon.code}.` };
  }

  if (coupon.type === "free_shipping") return { discount: 0, error: null };

  let discount = coupon.type === "percentage"
    ? subtotal * (coupon.value / 100)
    : coupon.value;

  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  // Never discount below zero, and never more than the basket is worth.
  discount = Math.max(0, Math.min(discount, subtotal));

  return { discount: round2(discount), error: null };
}

export function shippingFor(
  subtotalAfterDiscount: number,
  lines: PricedLine[],
  rule: ShippingRule | null,
  couponGivesFreeShipping: boolean,
): number {
  // Nothing to deliver: an empty basket must never quote a delivery charge.
  if (!rule || couponGivesFreeShipping || lines.length === 0) return 0;

  const hazmat = lines.some(line => line.isHazmat) ? rule.hazmatSurcharge : 0;
  const qualifiesFree = rule.freeAboveValue !== null && subtotalAfterDiscount >= rule.freeAboveValue;

  // The hazmat surcharge is a courier cost, so it still applies on free delivery.
  return round2(qualifiesFree ? hazmat : rule.amount + hazmat);
}

/**
 * GST already inside a tax-inclusive amount: amount * rate / (100 + rate).
 * Computed per line so mixed tax rates in one basket stay correct.
 */
export function taxWithin(lines: PricedLine[], discountTotal: number, subtotal: number): number {
  if (subtotal <= 0) return 0;

  const tax = lines.reduce((sum, line) => {
    // Spread the discount across lines in proportion to their value.
    const share = subtotal > 0 ? line.lineTotal / subtotal : 0;
    const taxable = line.lineTotal - discountTotal * share;
    return sum + taxable * (line.taxRate / (100 + line.taxRate));
  }, 0);

  return round2(Math.max(0, tax));
}

export function calculateTotals(
  lines: PricedLine[],
  coupon: CouponRule | null,
  shipping: ShippingRule | null,
): OrderTotals {
  const subtotal = subtotalOf(lines);
  const { discount, error } = applyCoupon(subtotal, coupon);
  const afterDiscount = round2(subtotal - discount);
  const shippingTotal = shippingFor(
    afterDiscount,
    lines,
    shipping,
    !error && coupon?.type === "free_shipping",
  );
  const taxTotal = taxWithin(lines, discount, subtotal);

  return {
    subtotal,
    discountTotal: discount,
    shippingTotal,
    taxTotal,
    grandTotal: round2(afterDiscount + shippingTotal),
    couponCode: coupon && !error ? coupon.code : null,
    couponError: error,
  };
}
