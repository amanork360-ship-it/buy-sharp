import { NextResponse } from "next/server";
import crypto from "crypto";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";

export async function POST(req: Request) {
  try {
    const { getServerSecret } = await import("@/lib/server-env");
    const secret = getServerSecret("PAYSTACK_SECRET_KEY");
    if (!secret) {
      console.error("Paystack webhook received but PAYSTACK_SECRET_KEY is unset");
      return NextResponse.json(
        { error: "Webhook secret unconfigured" },
        { status: 500 },
      );
    }

    const signature = req.headers.get("x-paystack-signature");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing x-paystack-signature header" },
        { status: 401 },
      );
    }

    // Read raw body for HMAC verification
    const rawBody = await req.text();
    const hash = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");

    // Timing-safe comparison to prevent timing attacks
    const hashBuf = Buffer.from(hash, "hex");
    const sigBuf = Buffer.from(signature, "hex");

    if (hashBuf.length !== sigBuf.length || !crypto.timingSafeEqual(hashBuf, sigBuf)) {
      console.warn("Paystack webhook signature mismatch");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    // We specifically care about charge.success
    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data.reference;
      const amountPesewas = Number(data.amount);
      const currency = data.currency;
      const channel = data.channel;
      const paidAt = data.paid_at || new Date().toISOString();

      if (!reference) {
        return NextResponse.json({ error: "No reference in payload" }, { status: 400 });
      }

      if (currency !== "GHS") {
        console.warn(`Unexpected currency in Paystack charge: ${currency}`);
      }

      if (isInsforgeConfigured()) {
        const insforge = getInsforgeAdminClient()!;

        // 1. Fetch matching payment record
        const { data: payments, error: findError } = await insforge.database
          .from("payments")
          .select("id, order_id, amount_ghs, status")
          .eq("reference", reference)
          .limit(1);

        if (findError || !payments || payments.length === 0) {
          console.warn(`Webhook: Payment reference not found: ${reference}`);
          // Return 200 so Paystack does not retry endlessly for untracked references
          return NextResponse.json({ received: true, note: "Reference untracked" });
        }

        const payment = payments[0] as {
          id: string;
          order_id: string;
          amount_ghs: number;
          status: string;
        };

        // 2. Idempotency check: if already success, no-op
        if (payment.status === "success") {
          return NextResponse.json({ received: true, note: "Already processed" });
        }

        // 3. Amount verification
        const expectedPesewas = Math.round(Number(payment.amount_ghs) * 100);
        if (amountPesewas < expectedPesewas) {
          console.error(
            `Webhook underpayment for ${reference}: expected ${expectedPesewas}, got ${amountPesewas}`,
          );
          await insforge.database
            .from("payments")
            .update({
              status: "failed",
              metadata: { error: "Underpayment detected", data },
            })
            .eq("id", payment.id);

          return NextResponse.json({ error: "Underpayment detected" }, { status: 400 });
        }

        // 4. Update payment record
        await insforge.database
          .from("payments")
          .update({
            status: "success",
            channel,
            paid_at: paidAt,
            metadata: data,
          })
          .eq("id", payment.id);

        // 5. Update order record to paid
        await insforge.database
          .from("orders")
          .update({
            payment_status: "paid",
            payment_method: channel === "mobile_money" ? "mtn_momo" : "card",
            status: "preparing",
          })
          .eq("id", payment.order_id);

        console.log(`Payment confirmed via webhook for Order: ${payment.order_id}`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Paystack webhook handler error:", err);
    return NextResponse.json(
      { error: "Internal webhook processing error" },
      { status: 500 },
    );
  }
}
