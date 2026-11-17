import { NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/paystack";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawRef = searchParams.get("reference") || searchParams.get("trxref");
  const reference = rawRef ? rawRef.split("?")[0].trim() : null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tosharp.amanork360.workers.dev";

  if (!reference) {
    return NextResponse.redirect(`${appUrl}/shop/amas-kitchen?pay=missing_ref`);
  }

  try {
    const data = await verifyTransaction(reference);

    if (data.status !== "success") {
      return NextResponse.redirect(`${appUrl}/shop/amas-kitchen?pay=failed`);
    }

    if (isInsforgeConfigured()) {
      const insforge = getInsforgeAdminClient()!;

      // Lookup matching payment record
      const { data: payments, error: findError } = await insforge.database
        .from("payments")
        .select("id, order_id, status")
        .eq("reference", reference)
        .limit(1);

      if (findError) {
        console.error("Paystack verify payment lookup error:", findError);
      }

      if (payments && payments.length > 0) {
        const payment = payments[0] as { id: string; order_id: string; status: string };

        // Mark payment successful if not already
        if (payment.status !== "success") {
          const { error: payErr } = await insforge.database
            .from("payments")
            .update({
              status: "success",
              channel: data.channel,
              paid_at: new Date().toISOString(),
              metadata: data,
            })
            .eq("id", payment.id);

          if (payErr) {
            console.error("Failed to update payment status:", payErr);
          }

          const { error: ordErr } = await insforge.database
            .from("orders")
            .update({
              payment_status: "paid",
              payment_method: data.channel === "mobile_money" ? "mtn_momo" : "card",
              status: "preparing",
            })
            .eq("id", payment.order_id);

          if (ordErr) {
            console.error("Failed to update order status:", ordErr);
          }
        }

        // Direct user straight to their verified digital receipt!
        return NextResponse.redirect(`${appUrl}/receipt/${payment.order_id}`);
      }
    }

    // Fallback if DB record wasn't found but transaction was verified
    const orderIdFromMeta = data.metadata?.orderId as string | undefined;
    if (orderIdFromMeta) {
      return NextResponse.redirect(`${appUrl}/receipt/${orderIdFromMeta}`);
    }

    return NextResponse.redirect(
      `${appUrl}/?pay=verified&ref=${encodeURIComponent(reference)}`,
    );
  } catch (err) {
    console.error("Paystack verify callback error:", err);
    return NextResponse.redirect(`${appUrl}/shop/amas-kitchen?pay=error`);
  }
}
