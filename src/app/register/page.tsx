import { redirect } from "next/navigation";

/**
 * Customer registration is no longer needed.
 * Phone + WhatsApp OTP verification happens inline at checkout.
 * Redirect to home page.
 */
export default function Page() {
  redirect("/");
}
