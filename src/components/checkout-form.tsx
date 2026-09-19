"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";
import { SlotPicker } from "@/components/slot-picker";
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

/* ───────── Phone verification step (Firebase Phone Auth) ──────────────── */

function PhoneVerification({ onVerified }: { onVerified: (phone: string) => void }) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<import("firebase/auth").ConfirmationResult | null>(null);

  // Resend countdown
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Auto-focus OTP input
  useEffect(() => {
    if (step === "otp") otpRef.current?.focus();
  }, [step]);

  const sendOtp = async () => {
    setError(null);
    setMessage(null);
    setSending(true);

    try {
      const res = await fetch("/api/auth/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      setMessage("WhatsApp OTP sent!");
      setStep("otp");
      setCountdown(30);
    } catch (err: any) {
      console.error("WhatsApp send error:", err);
      setError(err instanceof Error ? err.message : "Could not send OTP. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const verify = async () => {
    setError(null);
    setVerifying(true);

    try {
      const res = await fetch("/api/auth/whatsapp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otp }),
      });
      
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }

      onVerified(data.phone);
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="otp-section">
      <div className="otp-header">
        <div className="otp-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
        </div>
        <div>
          <h2>Verify your phone number</h2>
          <p>We&apos;ll send a 6-digit OTP via WhatsApp</p>
        </div>
      </div>

      {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
      {message && !error && <p className="auth-alert auth-alert-ok" role="status">{message}</p>}

      {step === "phone" ? (
        <div className="otp-form">
          <label>
            Mobile number
            <div className="otp-phone-input">
              <span className="otp-country">+91</span>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/[^\d\s-+]/g, ""))}
                placeholder="98765 43210"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={15}
                required
              />
            </div>
          </label>
          <button
            id="checkout-send-otp"
            className="button button-dark wide"
            onClick={sendOtp}
            disabled={sending || phone.replace(/\D/g, "").length < 10}
          >
            {sending ? "Sending OTP…" : "Send WhatsApp OTP"} <Icon name="arrow"/>
          </button>
        </div>
      ) : (
        <div className="otp-form">
          <label>
            Enter 6-digit OTP
            <input
              ref={otpRef}
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="• • • • • •"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="otp-input"
              required
            />
          </label>
          <button
            className="button button-dark wide"
            onClick={verify}
            disabled={verifying || otp.length !== 6}
          >
            {verifying ? "Verifying…" : "Verify & continue"} <Icon name="arrow"/>
          </button>
          <div className="otp-actions">
            <button
              type="button"
              className="otp-resend"
              disabled={countdown > 0}
              onClick={() => { setOtp(""); sendOtp(); }}
            >
              {countdown > 0 ? `Resend in ${countdown}s` : "Resend OTP"}
            </button>
            <button
              type="button"
              className="otp-change"
              onClick={() => { setStep("phone"); setOtp(""); setError(null); setMessage(null); confirmationRef.current = null; }}
            >
              Change number
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── Main checkout form ─────────────────────────────────────────── */

/**
 * Delivery details plus payment.
 *
 * The form only carries the address. Prices are recomputed server side in
 * startCheckout, so nothing here can change what is charged.
 *
 * Flow: phone → OTP verification → delivery details → payment.
 */
export function CheckoutForm({ codEnabled = true }: { codEnabled?: boolean }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(startCheckout, EMPTY);
  const [codState, codAction, codPending] = useActionState(placeCodOrder, EMPTY);
  const [status, setStatus] = useState<string | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const opened = useRef<string | null>(null);

  // Restore verified phone from sessionStorage (set by account page login)
  useEffect(() => {
    const stored = sessionStorage.getItem("bb_verified_phone");
    if (stored) setVerifiedPhone(stored);
  }, []);

  // Save to sessionStorage when verified at checkout too
  const handleVerified = (phone: string) => {
    sessionStorage.setItem("bb_verified_phone", phone);
    setVerifiedPhone(phone);
  };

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

  // Step 1: Phone verification
  if (!verifiedPhone) {
    return <PhoneVerification onVerified={handleVerified} />;
  }

  // Step 2: Delivery details + payment (phone pre-filled and locked)
  return <>
    <div className="otp-verified-badge">
      <Icon name="shield" size={14}/> Verified: {verifiedPhone}
      <button type="button" className="otp-change-inline" onClick={() => setVerifiedPhone(null)}>Change</button>
    </div>

    <h2>Delivery details</h2>
    {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
    {status && !error && <p className="auth-alert auth-alert-ok" role="status">{status}</p>}

    <form action={action} id="checkout-form">
      <div className="form-grid">
        <label>First name<input name="firstName" placeholder="First name" autoComplete="given-name" required/></label>
        <label>Last name<input name="lastName" placeholder="Last name" autoComplete="family-name"/></label>
        <label className="full">
          Mobile number
          <input name="phone" value={verifiedPhone} readOnly className="verified-field"/>
        </label>
        <label className="full">Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
        <label className="full">Delivery address<input name="line1" placeholder="Flat, street, locality" autoComplete="street-address" required/></label>
        <label>City<input name="city" defaultValue="Bengaluru" readOnly/></label>
        <label>Pincode<input name="pincode" placeholder="560001" inputMode="numeric" autoComplete="postal-code" required/></label>
        <label className="full">GST number <small>(optional, for business purchases)</small><input name="gstNumber" placeholder="29ABCDE1234F1Z5"/></label>
      </div>

      <h2>Installation slot</h2>
      <SlotPicker name="installationSlot" />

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
