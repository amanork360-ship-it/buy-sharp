export function shouldSimulatePayments(): boolean {
  if (process.env.NEXT_PUBLIC_DEV_SIMULATE_PAYMENTS === "true") return true;
  if (process.env.NODE_ENV === "development") {
    return !process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
  }
  return !process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
}

export function getPaystackPublicKey(): string | undefined {
  return process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || undefined;
}

/** Amount in pesewas (Paystack expects lowest currency unit). */
export function ghsToPesewas(ghs: number): number {
  return Math.round(ghs * 100);
}

export interface InitializePayload {
  email: string;
  amountGhs: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
  channels?: Array<"card" | "mobile_money" | "bank" | "ussd" | "qr">;
}

export async function initializeTransaction(payload: InitializePayload) {
  const { getServerSecret } = await import("@/lib/server-env");
  const secret = getServerSecret("PAYSTACK_SECRET_KEY");
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: payload.email,
      amount: ghsToPesewas(payload.amountGhs),
      currency: "GHS",
      reference: payload.reference,
      callback_url: payload.callbackUrl,
      metadata: payload.metadata,
      channels: payload.channels ?? ["card", "mobile_money"],
    }),
  });

  const json = (await res.json()) as {
    status: boolean;
    message: string;
    data?: { authorization_url: string; access_code: string; reference: string };
  };

  if (!res.ok || !json.status || !json.data) {
    throw new Error(json.message || "Failed to initialize Paystack payment");
  }

  return json.data;
}

export async function verifyTransaction(reference: string) {
  const { getServerSecret } = await import("@/lib/server-env");
  const secret = getServerSecret("PAYSTACK_SECRET_KEY");
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secret}` },
    },
  );

  const json = (await res.json()) as {
    status: boolean;
    message: string;
    data?: {
      status: string;
      amount: number;
      currency: string;
      channel: string;
      reference: string;
      metadata?: Record<string, unknown>;
    };
  };

  if (!res.ok || !json.status || !json.data) {
    throw new Error(json.message || "Failed to verify Paystack payment");
  }

  return json.data;
}
