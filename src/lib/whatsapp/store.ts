// Global memory store for OTPs
// In development, Next.js clears modules on HMR, so we use globalThis to keep it alive.
const globalForOtp = globalThis as unknown as {
  otpStore: Map<string, { code: string; expiresAt: number }>;
};

export const otpStore = globalForOtp.otpStore || new Map<string, { code: string; expiresAt: number }>();

if (process.env.NODE_ENV !== "production") {
  globalForOtp.otpStore = otpStore;
}
