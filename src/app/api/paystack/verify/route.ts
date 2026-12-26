import { NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/paystack";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";
import { getSiteUrl } from "@/lib/site-url";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference");
  const appUrl = url.origin.includes("localhost") ? url.origin : getSiteUrl();

  if (!reference) {
    return NextResponse.redirect(`${appUrl}/?pay=missing_ref`);
  }

  try {
    const data = await verifyTransaction(reference);

    if (data.status !== "success") {
      return NextResponse.redirect(`${appUrl}/?pay=failed`);
    }

    if (String(data.currency ?? "").toUpperCase() !== "GHS") {
      return NextResponse.redirect(`${appUrl}/?pay=invalid_currency`);
    }

    if (isInsforgeConfigured()) {
      const insforge = getInsforgeAdminClient();
      if (!insforge) {
        return NextResponse.redirect(`${appUrl}/?pay=server_config_error`);
      }

      const { data: payments } = await insforge.database
        .from("payments")
        .select("id, order_id, amount_ghs, status")
        .eq("reference", reference)
        .limit(1);

      if (payments && payments.length > 0) {
        const payment = payments[0] as {
          id: string;
          order_id: string;
          amount_ghs: number;
          status: string;
        };

        const expectedPesewas = Math.round(Number(payment.amount_ghs) * 100);
        if (Number(data.amount) < expectedPesewas) {
          return NextResponse.redirect(`${appUrl}/?pay=underpaid`);
        }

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

        return NextResponse.redirect(`${appUrl}/receipt/${payment.order_id}`);
      }
    }

    const orderIdFromMeta = data.metadata?.orderId as string | undefined;
    if (orderIdFromMeta) {
      return NextResponse.redirect(`${appUrl}/receipt/${orderIdFromMeta}`);
    }

    return NextResponse.redirect(
      `${appUrl}/?pay=verified&ref=${encodeURIComponent(reference)}`,
    );
  } catch (err) {
    console.error("Paystack verify callback error:", err);
    return NextResponse.redirect(`${appUrl}/?pay=error`);
  }
}
