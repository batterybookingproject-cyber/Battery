"use client";

import { useState, useEffect, useRef } from "react";
import { Icon } from "@/components/ui";

/**
 * Phone + OTP login gate for the account section.
 * Uses Firebase Phone Auth for free SMS OTP delivery.
 * Once verified, stores the phone in sessionStorage so the user
 * stays "logged in" for the browser session.
 */
export function PhoneLoginGate({ children }: { children: (phone: string) => React.ReactNode }) {
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Restore from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem("bb_verified_phone");
    if (stored) setVerifiedPhone(stored);
    setLoaded(true);
  }, []);

  const handleVerified = (phone: string) => {
    sessionStorage.setItem("bb_verified_phone", phone);
    setVerifiedPhone(phone);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("bb_verified_phone");
    setVerifiedPhone(null);
  };

  if (!loaded) return null; // Avoid flash

  if (!verifiedPhone) {
    return <PhoneLogin onVerified={handleVerified} />;
  }

  return (
    <>
      <div className="otp-verified-badge" style={{ marginBottom: 0 }}>
        <Icon name="shield" size={14}/> Logged in: {verifiedPhone}
        <button type="button" className="otp-change-inline" onClick={handleLogout}>Sign out</button>
      </div>
      {children(verifiedPhone)}
    </>
  );
}

/* ── Phone login form (Firebase Phone Auth) ──────────────────────── */

function PhoneLogin({ onVerified }: { onVerified: (phone: string) => void }) {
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

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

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
      
      if (!res.ok) throw new Error(data.detail || data.error || "Failed to send OTP");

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
    <div className="account-login-gate">
      <div className="otp-section">
        <div className="otp-header">
          <div className="otp-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </div>
          <div>
            <h2>Login to your account</h2>
            <p>Verify your phone number via WhatsApp</p>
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
                  onChange={e => setPhone(e.target.value.replace(/[^\d\s\-+]/g, ""))}
                  placeholder="98765 43210"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={15}
                  required
                />
              </div>
            </label>
            <button
              id="account-send-otp"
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
              {verifying ? "Verifying…" : "Verify & login"} <Icon name="arrow"/>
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
    </div>
  );
}
