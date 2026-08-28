import { initializeApp, getApps } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Singleton Firebase app — avoids re-initialising on HMR. */
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);

// Use English for SMS messages
auth.languageCode = "en";

const isLocalhost = typeof window !== "undefined" && window.location.hostname === "localhost";

// In development, disable app verification so test phone numbers work
// without needing reCAPTCHA. Test numbers are configured in:
// Firebase Console → Authentication → Sign-in method → Phone → Test phone numbers.
if (isLocalhost) {
  auth.settings.appVerificationDisabledForTesting = true;
}

// Keep a singleton verifier to avoid creating multiple reCAPTCHA widgets.
let _verifier: RecaptchaVerifier | null = null;

/**
 * Gets or creates the reCAPTCHA verifier.
 * On localhost with test mode, creates a minimal invisible verifier.
 */
export function getRecaptchaVerifier(buttonId: string): RecaptchaVerifier {
  // Clean up existing verifier if present (e.g. on resend)
  if (_verifier) {
    try { _verifier.clear(); } catch { /* ignore */ }
    _verifier = null;
  }

  _verifier = new RecaptchaVerifier(auth, buttonId, {
    size: "invisible",
  });

  return _verifier;
}

/**
 * Sends an OTP SMS to the given phone number via Firebase.
 * Returns a ConfirmationResult that can be used to verify the code.
 */
export async function sendFirebaseOtp(
  phone: string,
  buttonId: string,
): Promise<ConfirmationResult> {
  // Ensure phone has +91 prefix
  const formatted = phone.replace(/\D/g, "");
  const fullPhone = formatted.length === 10 ? `+91${formatted}` : `+${formatted}`;

  const verifier = getRecaptchaVerifier(buttonId);
  const confirmationResult = await signInWithPhoneNumber(auth, fullPhone, verifier);
  return confirmationResult;
}

/**
 * Verifies the OTP code entered by the user.
 * Returns the verified phone number on success.
 */
export async function verifyFirebaseOtp(
  confirmationResult: ConfirmationResult,
  code: string,
): Promise<{ verified: boolean; phone: string | null; error?: string }> {
  try {
    const result = await confirmationResult.confirm(code);
    const phone = result.user.phoneNumber;
    return { verified: true, phone };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Verification failed.";
    if (msg.includes("invalid-verification-code")) {
      return { verified: false, phone: null, error: "Incorrect OTP. Please try again." };
    }
    if (msg.includes("code-expired")) {
      return { verified: false, phone: null, error: "OTP has expired. Please request a new one." };
    }
    return { verified: false, phone: null, error: "Verification failed. Please try again." };
  }
}

export { auth };
