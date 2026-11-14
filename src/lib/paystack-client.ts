/** Client-safe Paystack helpers (no secret key). */

export function clientShouldSimulatePayments(): boolean {
  if (process.env.NEXT_PUBLIC_DEV_SIMULATE_PAYMENTS === "true") return true;
  return !process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
}

export function clientPaystackPublicKey(): string | undefined {
  return process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || undefined;
}

export function appBaseUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}
