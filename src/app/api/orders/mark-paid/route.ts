import { NextResponse } from "next/server";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";

/**
 * POST /api/orders/mark-paid
 * Manually marks an order as paid when Paystack confirmed it but the
 * database update failed (e.g. network issue during verify/webhook).
 * Uses the admin/service-role key to bypass RLS.
 */
export async function POST(req: Request) {
  try {
    const { orderId } = (await req.json()) as { orderId: string };

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    if (!isInsforgeConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const insforge = getInsforgeAdminClient();
    if (!insforge) {
      return NextResponse.json({ error: "Admin client unavailable — check INSFORGE_API_KEY" }, { status: 503 });
    }

    // Update the order payment status
    const { error: orderErr } = await insforge.database
      .from("orders")
      .update({
        payment_status: "paid",
        status: "preparing",
      })
      .eq("id", orderId);

    if (orderErr) {
      console.error("mark-paid order update error:", orderErr);
      return NextResponse.json({ error: orderErr.message }, { status: 500 });
    }

    // Also update the linked payment record if it exists
    await insforge.database
      .from("payments")
      .update({
        status: "success",
        paid_at: new Date().toISOString(),
        metadata: { manually_marked: true, marked_at: new Date().toISOString() },
      })
      .eq("order_id", orderId)
      .neq("status", "success"); // Don't overwrite already-confirmed payments

    console.log(`Order ${orderId} manually marked as paid`);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("mark-paid error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
