import { NextResponse } from "next/server";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";

/**
 * POST /api/orders/mark-paid
 * Manually marks an order as paid when Paystack confirmed it but the
 * database update failed. Strictly requires an authenticated shop owner.
 */
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId } = (await req.json()) as { orderId: string };
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    if (!isInsforgeConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const insforge = getInsforgeAdminClient();
    if (!insforge) {
      return NextResponse.json({ error: "Admin client unavailable" }, { status: 503 });
    }

    const { data: userData, error: userErr } = await insforge.auth.getUser(token);
    if (userErr || !userData?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify the authenticated user owns the shop for this order
    const { data: orderRow, error: fetchErr } = await insforge.database
      .from("orders")
      .select("id, shop_id")
      .eq("id", orderId)
      .single();

    if (fetchErr || !orderRow) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { data: shopRow } = await insforge.database
      .from("shops")
      .select("owner_id")
      .eq("id", (orderRow as { shop_id: string }).shop_id)
      .single();

    if (!shopRow || (shopRow as { owner_id: string | null }).owner_id !== userData.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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

    await insforge.database
      .from("payments")
      .update({
        status: "success",
        paid_at: new Date().toISOString(),
        metadata: { manually_marked: true, marked_at: new Date().toISOString() },
      })
      .eq("order_id", orderId)
      .neq("status", "success");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("mark-paid error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
