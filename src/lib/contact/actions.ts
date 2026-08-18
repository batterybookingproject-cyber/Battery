"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { checkRateLimit, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { sendEnquiryAlert } from "@/lib/email/send";

export type ContactState = { error?: string; message?: string };

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().max(20).optional().default(""),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(10, "Tell us a little more.").max(4000),
});

/**
 * Contact form: stored in the database and emailed to the desk
 * (documentation section 6.4).
 *
 * Anyone may insert an enquiry under RLS; only staff may read the inbox.
 */
export async function submitEnquiry(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    subject: formData.get("subject") ?? "",
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  if (!await checkRateLimit("contact")) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  const { data, error } = await supabase.from("enquiries").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    subject: parsed.data.subject || null,
    message: parsed.data.message,
  }).select("id").maybeSingle();

  if (error) return { error: "Could not send that just now. Please try again." };

  if (data) {
    await sendEnquiryAlert({
      id: data.id,
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject || null,
      message: parsed.data.message,
    });
  }

  return { message: "Thanks — the power desk will get back to you shortly." };
}
