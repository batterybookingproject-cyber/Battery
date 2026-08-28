"use client";

import { useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { addToCart, type CartActionState } from "@/lib/cart/actions";
import { notifyWhenBackInStock, checkPincode, type DetailState, type PincodeState } from "@/lib/catalog/detail-actions";
import type { DetailVariant } from "@/lib/catalog/detail";
import { trackAddToCart } from "@/lib/analytics/events";
import { toast } from "@/components/chrome/toast";

const EMPTY_CART: CartActionState = {};
const EMPTY: DetailState = {};
const EMPTY_PIN: PincodeState = {};

/**
 * Variant selection, quantity and add to cart.
 *
 * The add-to-cart button used to be a link to /cart that added nothing. It now
 * posts the selected variant to the server action, which re-reads the price
 * from the catalogue.
 */
export function BuyBox({
  variants, coreCharge, priceWithoutExchange,
}: { variants: DetailVariant[]; coreCharge: number; priceWithoutExchange: string }) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [state, action, pending] = useActionState(addToCart, EMPTY_CART);

  const selected = variants.find(v => v.id === selectedId) ?? variants[0];

  // Confirm the add and report it to analytics once the action resolves.
  useEffect(() => {
    if (!state.message || !selected) return;
    toast(state.message);
    trackAddToCart({
      item_id: selected.sku,
      item_name: selected.name,
      price: selected.price,
      quantity,
    });
  }, [state.message, selected, quantity]);

  const soldOut = !selected || selected.stock <= 0;
  const max = Math.max(1, selected?.stock ?? 1);

  return <>
    {variants.length > 1 && (
      <div className="capacity-options">
        <b>Choose a variant</b>
        <div>
          {variants.map(v => (
            <button
              key={v.id}
              type="button"
              className={v.id === selectedId ? "selected" : ""}
              onClick={() => { setSelectedId(v.id); setQuantity(1); }}
              disabled={v.stock <= 0}
              title={v.stock <= 0 ? "Out of stock" : `${v.stock} in stock`}
            >
              {v.name} · {v.priceLabel}
            </button>
          ))}
        </div>
      </div>
    )}

    {selected && (
      <p className="stock-line">
        {soldOut ? <span className="stock-out-text">Out of stock</span>
          : selected.stock <= selected.lowStockThreshold
            ? <span className="stock-low-text">Only {selected.stock} left</span>
            : <span className="stock-in-text">In stock</span>}
        <small>SKU {selected.sku}</small>
      </p>
    )}

    {coreCharge > 0 && (
      <ul className="exchange-prices">
        <li><span>With old battery</span><b>{selected?.priceLabel}</b></li>
        <li><span>Without old battery</span><b>{priceWithoutExchange}</b></li>
      </ul>
    )}

    {state.error && <p className="auth-alert auth-alert-error" role="alert">{state.error}</p>}
    {state.message && <p className="auth-alert auth-alert-ok" role="status">{state.message}</p>}

    {soldOut ? (
      <NotifyMe variantId={selected?.id ?? ""}/>
    ) : (
      <form action={action} className="buy-row">
        <input type="hidden" name="variantId" value={selectedId}/>
        <input type="hidden" name="quantity" value={quantity}/>
        <div className="quantity">
          <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="Reduce quantity">
            <Icon name="minus" size={15}/>
          </button>
          <b>{quantity}</b>
          <button type="button" onClick={() => setQuantity(q => Math.min(max, q + 1))} aria-label="Increase quantity" disabled={quantity >= max}>
            <Icon name="plus" size={15}/>
          </button>
        </div>
        <button className="button button-dark wide" disabled={pending}>
          {pending ? "Adding…" : "Add to cart"} <Icon name="cart" size={17}/>
        </button>
      </form>
    )}
  </>;
}

/** Back-in-stock subscription, shown in place of add-to-cart when sold out. */
export function NotifyMe({ variantId }: { variantId: string }) {
  const [state, action, pending] = useActionState(notifyWhenBackInStock, EMPTY);

  if (state.message) {
    return <p className="auth-alert auth-alert-ok" role="status">{state.message}</p>;
  }

  return (
    <form action={action} className="notify-form">
      <input type="hidden" name="variantId" value={variantId}/>
      <label>Email me when it is back
        <input name="email" type="email" placeholder="you@example.com" required/>
      </label>
      {state.error && <small className="coupon-error">{state.error}</small>}
      <button className="button button-light wide" disabled={pending}>
        {pending ? "Signing up…" : "Notify me"} <Icon name="bolt" size={15}/>
      </button>
    </form>
  );
}

/** Pincode serviceability and delivery estimate. */
export function PincodeCheck() {
  const [state, action, pending] = useActionState(checkPincode, EMPTY_PIN);
  const result = state.result;

  return (
    <form action={action} className="delivery-card">
      <span><Icon name="pin"/></span>
      <div>
        <b>Delivery &amp; installation</b>
        {result
          ? result.serviceable
            ? <p className="pincode-available">
                ✅ {[result.area, result.city, result.zone].filter(Boolean).join(", ")}
                {result.estimate ? ` · ${result.estimate}` : ""}
                {result.charge ? ` · ${result.charge}` : ""}
              </p>
            : <p className="pincode-unavailable" style={{ lineHeight: 1.4, marginTop: 4 }}>
                ❌ We are not currently available in this location, we will get back soon.
              </p>
          : <p>{state.error ?? "Enter your pincode to check delivery availability."}</p>}
        <input name="pincode" inputMode="numeric" maxLength={6} placeholder="560001" aria-label="Pincode"/>
      </div>
      <button disabled={pending}>{pending ? "…" : "Check"}</button>
    </form>
  );
}

