"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInToAdmin, type AuthState } from "@/lib/auth/actions";

const EMPTY: AuthState = {};

/**
 * Back-office sign-in form. Deliberately plain: no social sign-in, no
 * self-registration, no "forgot password" that would let anyone trigger mail to
 * a staff address. Accounts are created by a super admin in /admin/staff.
 */
export function AdminLoginForm({ next, notice }: { next: string; notice: string }) {
  const [state, formAction, pending] = useActionState(signInToAdmin, EMPTY);

  return (
    <form action={formAction}>
      <input type="hidden" name="next" value={next}/>

      {state.error
        ? <p className="auth-alert auth-alert-error" role="alert">{state.error}</p>
        : notice && <p className="auth-alert auth-alert-ok">{notice}</p>}

      <label>
        Work email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          placeholder="you@batterybooking.in"
        />
      </label>

      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
      </label>

      <button className="button" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in to admin"}
      </button>

      <Link href="/">Back to the storefront</Link>
    </form>
  );
}
