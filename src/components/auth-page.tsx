"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon, Logo, Eyebrow } from "@/components/ui";
import {
  signIn, signUp, requestPasswordReset, updatePassword,
  signInWithGoogle, type AuthState,
} from "@/lib/auth/actions";


/** Google's own mark, so the button is recognisable at a glance. */
function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"/>
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.46 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"/>
    </svg>
  );
}

const EMPTY: AuthState = {};

/**
 * Login, register, forgot-password and reset-password.
 *
 * Markup and class names are unchanged from the Stage 1 design; the forms are
 * now wired to server actions. `next` carries the page the visitor was heading
 * to before the guard sent them here.
 */
export function AuthPage({ page, next = "", notice = "", googleEnabled = false }: {
  page: string;
  next?: string;
  notice?: string;
  /** Only offered when the provider is actually switched on for the project. */
  googleEnabled?: boolean;
}) {
  const register = page === "register";
  const resetting = page === "reset-password";
  const forgot = page === "forgot-password";
  const recovery = forgot || resetting;

  const action = register ? signUp : resetting ? updatePassword : forgot ? requestPasswordReset : signIn;
  const [state, formAction, pending] = useActionState(action, EMPTY);

  const heading = resetting ? "Choose a new password."
    : forgot ? "Let’s get you back in."
    : register ? "Start your BatteryBooking."
    : "Good to see you.";

  const eyebrow = recovery ? "ACCOUNT RECOVERY" : register ? "CREATE ACCOUNT" : "WELCOME BACK";

  const intro = resetting ? "Pick something you have not used before."
    : forgot ? "We will send a reset link to your inbox."
    : "Your orders and warranties, all in one place.";

  const submitLabel = resetting ? "Save new password"
    : forgot ? "Send reset link"
    : register ? "Create account"
    : "Sign in";

  const message = state.message;
  const error = state.error || notice;
  const busy = pending;

  return <main className="auth-page">
    <div className="auth-card">
      <Link href="/" className="back-home">← Back to shop</Link>
      <Logo/>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>{heading}</h1>
      <p>{intro}</p>

      {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
      {message && <p className="auth-alert auth-alert-ok" role="status">{message}</p>}

      {!recovery && googleEnabled && <>
        <form action={signInWithGoogle}>
          <input type="hidden" name="next" value={next}/>
          <button className="button button-light wide google-button" disabled={busy}>
            <GoogleMark/> Continue with Google
          </button>
        </form>
        <div className="auth-divider"><span>or</span></div>
      </>}

      <form action={formAction}>
        <input type="hidden" name="next" value={next}/>
        {register && <label>Full name<input name="fullName" placeholder="Your name" autoComplete="name" required/></label>}
        {!resetting && <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>}
        {!recovery && <label>Password<input name="password" type="password" placeholder="••••••••" autoComplete={register ? "new-password" : "current-password"} required/></label>}
        {resetting && <>
          <label>New password<input name="password" type="password" placeholder="••••••••" autoComplete="new-password" required/></label>
          <label>Confirm password<input name="confirm" type="password" placeholder="••••••••" autoComplete="new-password" required/></label>
        </>}
        <button className="button button-dark wide" disabled={busy}>
          {busy ? "Please wait…" : submitLabel} <Icon name="arrow"/>
        </button>
      </form>

      {!register && !recovery && <Link className="forgot-link" href="/forgot-password">Forgot your password?</Link>}
      {!register && !recovery && <small>New to BatteryBooking? <Link href="/register">Create an account</Link></small>}
      {register && <small>Already have an account? <Link href="/login">Sign in</Link></small>}
    </div>
  </main>;
}
