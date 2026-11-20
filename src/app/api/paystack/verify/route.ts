import { NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/paystack";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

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
      const { data: payments } = await insforge.database
        .from("payments")
        .select("id, order_id, status")
        .eq("reference", reference)
        .limit(1);

      if (payments && payments.length > 0) {
        const payment = payments[0] as { id: string; order_id: string; status: string };

        // Mark payment successful if not already
        if (payment.status !== "success") {
          await insforge.database
            .from("payments")
            .update({
              status: "success",
              channel: data.channel,
              paid_at: new Date().toISOString(),
              metadata: data,
            })
            .eq("id", payment.id);

          await insforge.database
            .from("orders")
            .update({
              payment_status: "paid",
              payment_method: data.channel === "mobile_money" ? "mtn_momo" : "card",
              status: "preparing",
            })
            .eq("id", payment.order_id);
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
