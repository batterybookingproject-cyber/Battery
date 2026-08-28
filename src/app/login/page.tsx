import { redirect } from "next/navigation";

/**
 * Customer login is no longer needed.
 * Phone + WhatsApp OTP verification happens inline at checkout.
 * Redirect to home page.
 */
export default function Page() {
  redirect("/");
}
