"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui";
import { checkPincode, type PincodeState } from "@/lib/catalog/detail-actions";

const EMPTY_PIN: PincodeState = {};

/**
 * Pincode gate on the cart page.
 * The checkout button only appears once the customer's pincode is confirmed
 * as serviceable. Keeps the checked pincode in state so the UI stays stable.
 */
export function CartPincodeGate() {
  const [state, action, pending] = useActionState(checkPincode, EMPTY_PIN);
  const [confirmed, setConfirmed] = useState(false);

  // Derive serviceability from the latest check
  const result = state.result;
  const serviceable = result?.serviceable === true;

  // Once confirmed and user hasn't re-checked, keep the gate open
  if (serviceable && !confirmed) setConfirmed(true);
  if (result && !result.serviceable && confirmed) setConfirmed(false);

  return (
    <div style={{ display: 'block', marginTop: 20 }}>
      <form action={action} className="delivery-card" style={{ marginBottom: 15, background: 'white' }}>
        <span><Icon name="pin"/></span>
        <div>
          <b>Delivery pincode</b>
          {result
            ? serviceable
              ? <p className="pincode-available">
                  ✅ {[result.area, result.city, result.zone].filter(Boolean).join(", ")}
                  {result.estimate ? ` · ${result.estimate}` : ""}
                </p>
              : <p className="pincode-unavailable" style={{ lineHeight: 1.4, marginTop: 4 }}>
                  ❌ We are not currently available in this location, we will get back soon.
                </p>
            : <p>Enter your pincode to confirm delivery availability.</p>}
          <input
            name="pincode"
            inputMode="numeric"
            maxLength={6}
            placeholder="560001"
            aria-label="Delivery pincode"
            required
          />
          {state.error && <small className="coupon-error" style={{ display: 'block', marginTop: 5 }}>{state.error}</small>}
        </div>
        <button className="button button-light" disabled={pending}>
          {pending ? "…" : "Check"}
        </button>
      </form>

      {serviceable ? (
        <Link href="/checkout" className="button button-dark wide">
          Proceed to checkout <Icon name="arrow"/>
        </Link>
      ) : (
        <button 
          className="button button-dark wide" 
          type="button"
          onClick={(e) => {
            e.preventDefault();
            const message = result 
              ? "We are not currently available in this location" 
              : "Please check your delivery pincode first";
            import("@/components/chrome/toast").then(m => m.toast(message, "error"));
          }}
        >
          Proceed to checkout <Icon name="arrow"/>
        </button>
      )}

      <p className="summary-secure" style={{ marginTop: 12, justifyContent: 'center' }}>
        <Icon name="shield" size={14}/> Encrypted, secure checkout
      </p>
    </div>
  );
}
