/**
 * In-memory OTP store with expiry. In production, swap for a Redis-backed
 * store. For now this works for single-instance deployments.
 *
 * Each phone number has exactly one active OTP at a time.
 */

type OtpEntry = {
  code: string;
  expiresAt: number;
  attempts: number;
};

const store = new Map<string, OtpEntry>();

const OTP_LENGTH = 6;
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;

/** Normalise to digits only, ensuring +91 prefix. */
export function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

/** Generate a random 6-digit OTP. */
function generateOtp(): string {
  const n = Math.floor(100_000 + Math.random() * 900_000);
  return String(n).slice(0, OTP_LENGTH);
}

/**
 * Create and store a new OTP for the given phone number.
 * Returns the OTP code (for sending via WhatsApp).
 */
export function createOtp(phone: string): string {
  const normalised = normalisePhone(phone);
  const code = generateOtp();
  store.set(normalised, {
    code,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
    attempts: 0,
  });
  return code;
}

/**
 * Verify the supplied code against the stored OTP.
 * Returns `true` on success, `false` otherwise.
 * The entry is deleted on success or after max attempts.
 */
export function verifyOtp(phone: string, code: string): { valid: boolean; error?: string } {
  const normalised = normalisePhone(phone);
  const entry = store.get(normalised);

  if (!entry) return { valid: false, error: "No OTP was sent to this number. Please request a new one." };

  if (Date.now() > entry.expiresAt) {
    store.delete(normalised);
    return { valid: false, error: "OTP has expired. Please request a new one." };
  }

  entry.attempts += 1;
  if (entry.attempts > MAX_ATTEMPTS) {
    store.delete(normalised);
    return { valid: false, error: "Too many attempts. Please request a new OTP." };
  }

  if (entry.code !== code.trim()) {
    return { valid: false, error: `Incorrect OTP. ${MAX_ATTEMPTS - entry.attempts} attempts remaining.` };
  }

  // Success
  store.delete(normalised);
  return { valid: true };
}

/** Clean up expired entries (called periodically). */
export function cleanupExpired(): void {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now > entry.expiresAt) store.delete(key);
  }
}
