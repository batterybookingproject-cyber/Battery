"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui";
import { submitEnquiry, type ContactState } from "@/lib/contact/actions";

const EMPTY: ContactState = {};

/** Contact form: stored in the database and emailed to the desk. */
export function ContactForm() {
  const [state, action, pending] = useActionState(submitEnquiry, EMPTY);

  if (state.message) {
    return <div className="contact-form">
      <p className="auth-alert auth-alert-ok" role="status">{state.message}</p>
    </div>;
  }

  return (
    <form className="contact-form" action={action}>
      {state.error && <p className="auth-alert auth-alert-error" role="alert">{state.error}</p>}
      <label>Your name<input name="name" placeholder="Your name" autoComplete="name" required/></label>
      <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
      <label>Mobile number<input name="phone" placeholder="+91" autoComplete="tel"/></label>
      <label>Subject<input name="subject" placeholder="What is this about?"/></label>
      <label>Message<textarea name="message" rows={5} placeholder="How can we help?" required/></label>
      <button className="button button-dark wide" disabled={pending}>
        {pending ? "Sending…" : "Send enquiry"} <Icon name="arrow"/>
      </button>
    </form>
  );
}
