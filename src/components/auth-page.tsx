"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon, Logo, Eyebrow } from "@/components/ui";
import {
  signIn, signUp, sendMagicLink, requestPasswordReset, updatePassword,
  signInWithGoogle, type AuthState,
} from "@/lib/auth/actions";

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
  const [magicState, magicAction, magicPending] = useActionState(sendMagicLink, EMPTY);

  const heading = resetting ? "Choose a new password."
    : forgot ? "Let’s get you back in."
    : register ? "Start your Voltloop."
    : "Good to see you.";

  const eyebrow = recovery ? "ACCOUNT RECOVERY" : register ? "CREATE ACCOUNT" : "WELCOME BACK";

  const intro = resetting ? "Pick something you have not used before."
    : forgot ? "We will send a reset link to your inbox."
    : "Your orders and warranties, all in one place.";

  const submitLabel = resetting ? "Save new password"
    : forgot ? "Send reset link"
    : register ? "Create account"
    : "Sign in";

  const message = state.message || magicState.message;
  const error = state.error || magicState.error || notice;
  const busy = pending || magicPending;

  return <main className="auth-page">
    <div className="auth-aside">
      <Logo/>
      <div>
        <Eyebrow>VOLTLOOP MEMBER</Eyebrow>
        <h1>Battery care,<br/><em>in one place.</em></h1>
        <p>Save your vehicles, track orders and keep warranties easy to find.</p>
      </div>
    </div>
    <div className="auth-card">
      <Link href="/" className="back-home">← Back to shop</Link>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>{heading}</h1>
      <p>{intro}</p>

      {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
      {message && <p className="auth-alert auth-alert-ok" role="status">{message}</p>}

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

        {/* Same form, different action, so the magic link reuses the email
            field above. formNoValidate skips the required password. */}
        {!recovery && !register && (
          <button type="submit" formAction={magicAction} formNoValidate className="forgot-link auth-alt" disabled={busy}>
            Email me a sign-in link instead
          </button>
        )}
      </form>

      {!recovery && googleEnabled && (
        <form action={signInWithGoogle} className="auth-alt">
          <input type="hidden" name="next" value={next}/>
          <button className="button button-light wide" disabled={busy}>Continue with Google</button>
        </form>
      )}

      {!register && !recovery && <Link className="forgot-link" href="/forgot-password">Forgot your password?</Link>}
      {!register && !recovery && <small>New to Voltloop? <Link href="/register">Create an account</Link></small>}
      {register && <small>Already have an account? <Link href="/login">Sign in</Link></small>}
    </div>
  </main>;
}
