import { redirect } from "next/navigation";

/**
 * Password reset is no longer needed for customers.
 * Redirect to home page.
 */
export default function Page() {
  redirect("/");
}
