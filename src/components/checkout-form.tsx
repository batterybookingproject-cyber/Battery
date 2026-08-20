"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";
import { startCheckout, placeCodOrder, confirmPayment, type CheckoutState } from "@/lib/orders/actions";

const EMPTY: CheckoutState = {};
const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = { open: () => void; on: (event: string, handler: (e: unknown) => void) => void };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

/** Loads Razorpay's checkout script once, on demand. */
function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise(resolve => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${RAZORPAY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Delivery details plus payment.
 *
 * The form only carries the address. Prices are recomputed server side in
 * startCheckout, so nothing here can change what is charged.
 */
export function CheckoutForm({ codEnabled = true }: { codEnabled?: boolean }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(startCheckout, EMPTY);
  const [codState, codAction, codPending] = useActionState(placeCodOrder, EMPTY);
  const [status, setStatus] = useState<string | null>(null);
  const opened = useRef<string | null>(null);

  useEffect(() => {
    const checkout = state.checkout;
    // Guard against re-opening the modal when React re-renders.
    if (!checkout || opened.current === checkout.razorpayOrderId) return;
    opened.current = checkout.razorpayOrderId;

    let cancelled = false;
    (async () => {
      const ready = await loadRazorpay();
      if (cancelled) return;
      if (!ready || !window.Razorpay) {
        setStatus("Could not load the payment window. Check your connection and try again.");
        return;
      }

      const razorpay = new window.Razorpay({
        key: checkout.keyId,
        amount: checkout.amountInPaise,
        currency: "INR",
        name: "BatteryBooking",
        description: `Order ${checkout.orderNumber}`,
        order_id: checkout.razorpayOrderId,
        prefill: { name: checkout.name, email: checkout.email, contact: checkout.phone },
        notes: { order_id: checkout.orderId },
        theme: { color: "#2456b8" },
        modal: {
          ondismiss: () => {
            opened.current = null;
            setStatus("Payment was cancelled. Your cart is still here when you are ready.");
          },
        },
        handler: async (response: RazorpayResponse) => {
          setStatus("Confirming your payment…");
          const result = await confirmPayment({
            orderId: checkout.orderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });
          if (result.ok) router.push(`/checkout/success/${result.orderNumber ?? checkout.orderNumber}`);
          else router.push(`/checkout/failed?reason=${encodeURIComponent(result.error ?? "verification")}`);
        },
      });

      razorpay.on("payment.failed", () => {
        opened.current = null;
        setStatus("That payment did not go through. You can try another method.");
      });

      razorpay.open();
    })();

    return () => { cancelled = true; };
  }, [state.checkout, router]);

  const error = state.error || codState.error;
  const busy = pending || codPending;

  return <>
    <h2>Delivery details</h2>
    {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
    {status && !error && <p className="auth-alert auth-alert-ok" role="status">{status}</p>}

    <form action={action} id="checkout-form">
      <div className="form-grid">
        <label>First name<input name="firstName" placeholder="First name" autoComplete="given-name" required/></label>
        <label>Last name<input name="lastName" placeholder="Last name" autoComplete="family-name"/></label>
        <label className="full">Mobile number<input name="phone" placeholder="+91" autoComplete="tel" required/></label>
        <label className="full">Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
        <label className="full">Delivery address<input name="line1" placeholder="Flat, street, locality" autoComplete="street-address" required/></label>
        <label>City<input name="city" defaultValue="Bengaluru" readOnly/></label>
        <label>Pincode<input name="pincode" placeholder="560001" inputMode="numeric" autoComplete="postal-code" required/></label>
        <label className="full">GST number <small>(optional, for business purchases)</small><input name="gstNumber" placeholder="29ABCDE1234F1Z5"/></label>
      </div>

      <h2>Delivery method</h2>
      <div className="delivery-choice selected">
        <span><Icon name="truck"/></span>
        <div><b>Express installation</b><p>Today, 2:00–6:00 PM · Free</p></div>
        <i>✓</i>
      </div>

      <h2>Payment</h2>
      <button className="button button-dark wide" disabled={busy}>
        {pending ? "Opening payment…" : "Pay securely with Razorpay"} <Icon name="arrow"/>
      </button>
      <p className="summary-secure"><Icon name="shield" size={14}/> UPI, cards, net banking, wallets and EMI</p>

      {/* Same form, different action, so COD reuses the address fields above. */}
      {codEnabled && (
        <button className="button button-light wide cod-button" formAction={codAction} disabled={busy}>
          {codPending ? "Placing order…" : "Pay on delivery instead"}
        </button>
      )}
    </form>
  </>;
}
