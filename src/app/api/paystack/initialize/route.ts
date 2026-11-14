import { NextResponse } from "next/server";
import { initializeTransaction, shouldSimulatePayments } from "@/lib/paystack";

export async function POST(request: Request) {
  if (shouldSimulatePayments()) {
    return NextResponse.json(
      {
        error:
          "Paystack keys missing — use Simulate Payment Success in the checkout drawer.",
        simulate: true,
      },
      { status: 400 },
    );
  }

  try {
    const body = (await request.json()) as {
      email: string;
      amountGhs: number;
      reference: string;
      callbackUrl: string;
      metadata?: Record<string, unknown>;
    };

    const data = await initializeTransaction({
      email: body.email,
      amountGhs: body.amountGhs,
      reference: body.reference,
      callbackUrl: body.callbackUrl,
      metadata: body.metadata,
      channels: ["card", "mobile_money"],
    });

    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Initialize failed" },
      { status: 500 },
    );
  }
}
