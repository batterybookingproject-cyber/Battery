"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { checkRateLimit, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";

export type NewsletterState = { error?: string; message?: string };

const schema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

/**
 * Newsletter signup (documentation section 6.5).
 *
 * Anyone may insert under RLS; only staff may read the list. Re-subscribing an
 * address that opted out flips it back on rather than erroring.
 */
export async function subscribeToNewsletter(
  _prev: NewsletterState, formData: FormData,
): Promise<NewsletterState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = schema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };

  if (!await checkRateLimit("contact", parsed.data)) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  const { error } = await supabase
    .from("newsletter_subscribers")
    .insert({ email: parsed.data, is_subscribed: true });

  // A duplicate means they are already on the list, which is not a failure.
  if (error && error.code !== "23505") {
    return { error: "Could not sign you up just now." };
  }

  return { message: "You're on the list. Watch your inbox." };
}
