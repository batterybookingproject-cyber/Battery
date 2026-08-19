"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui";
import {
  updateCartQuantity, removeFromCart, applyCouponCode, setBatteryExchange,
  type CartActionState,
} from "@/lib/cart/actions";

const EMPTY: CartActionState = {};

/**
 * Quantity stepper and remove control for one cart line.
 * Markup matches the Stage 1 design; the buttons are now real.
 */
export function CartQuantity({ variantId, quantity, stock }: { variantId: string; quantity: number; stock: number }) {
  const [, action, pending] = useActionState(updateCartQuantity, EMPTY);
  return (
    <form action={action} className="cart-qty">
      <input type="hidden" name="variantId" value={variantId}/>
      <button name="quantity" value={Math.max(0, quantity - 1)} disabled={pending} aria-label="Reduce quantity">−</button>
      <b>{quantity}</b>
      <button name="quantity" value={Math.min(stock, quantity + 1)} disabled={pending || quantity >= stock} aria-label="Increase quantity">+</button>
    </form>
  );
}

export function RemoveLine({ variantId }: { variantId: string }) {
  const [, action, pending] = useActionState(removeFromCart, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="variantId" value={variantId}/>
      <button className="remove-link" disabled={pending}>{pending ? "Removing…" : "Remove"}</button>
    </form>
  );
}

export function CouponForm({ applied, error }: { applied: string | null; error: string | null }) {
  const [state, action, pending] = useActionState(applyCouponCode, EMPTY);
  const message = state.error || error;
  return (
    <form action={action} className="coupon-form">
      <input name="code" defaultValue={applied ?? ""} placeholder="Coupon code" aria-label="Coupon code"/>
      <button className="button button-light" disabled={pending}>{pending ? "Checking…" : applied ? "Update" : "Apply"}</button>
      {message && <small className="coupon-error">{message}</small>}
      {!message && state.message && <small className="coupon-ok">{state.message}</small>}
    </form>
  );
}

/**
 * The old-battery exchange choice.
 *
 * Presented as the two prices side by side rather than a bare checkbox,
 * because that is how the trade quotes them and it makes the consequence of
 * the choice obvious before it is made.
 */
export function ExchangeToggle({ exchanging, savings }: { exchanging: boolean; savings: string }) {
  const [state, action, pending] = useActionState(setBatteryExchange, EMPTY);

  return (
    <form action={action} className={`exchange-box${exchanging ? " exchanging" : ""}`}>
      <input type="hidden" name="exchange" value={exchanging ? "no" : "yes"}/>

      <span><Icon name="bolt"/></span>

      <div>
        <b>{exchanging ? "Old battery being returned" : "Have an old battery to exchange?"}</b>
        <p>
          {exchanging
            ? `Core charge waived — you save ${savings}. Hand the old battery to the installer.`
            : `Return your old battery and save ${savings} on this order.`}
        </p>
        {state.error && <small className="exchange-error" role="alert">{state.error}</small>}
      </div>

      <button className={exchanging ? "button button-light" : "button button-dark"} disabled={pending}>
        {pending ? "Updating…" : exchanging ? "Remove" : "Apply exchange"}
      </button>
    </form>
  );
}
