import { NextResponse } from "next/server";
import { getInsforgeClient, isInsforgeConfigured } from "@/lib/insforge";
import { getInsforgeAdminClient } from "@/lib/insforge-server";
import { getServerSecret } from "@/lib/server-env";
import { getSiteUrl } from "@/lib/site-url";
import { seedProducts, seedShop } from "@/lib/data/seed";
import { shopMomoNumber } from "@/lib/format";
import type { FulfillmentType, Order, OrderItem } from "@/lib/types";

/** Get the next order number for a shop from the DB (MAX + 1) or fallback to 1. */
async function nextDbOrderNumber(
  dbClient: NonNullable<ReturnType<typeof getInsforgeClient>>,
  shopId: string,
): Promise<number> {
  try {
    const { data } = await dbClient.database
      .from("orders")
      .select("order_number")
      .eq("shop_id", shopId)
      .order("order_number", { ascending: false })
      .limit(1);
    const rows = data as { order_number: number }[] | null;
    if (rows && rows.length > 0) {
      return (rows[0].order_number ?? 0) + 1;
    }
    return 1;
  } catch {
    return Math.floor(Math.random() * 90000) + 10000;
  }
}

interface CheckoutRequest {
  shopId: string;
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentType;
  landmark?: string;
  items: { productId: string; quantity: number }[];
  simulate?: boolean;
  /** Customer sends Mobile Money directly to the shop (manual confirmation). */
  directMomo?: boolean;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as CheckoutRequest;
    const {
      shopId,
      customerName,
      customerPhone,
      fulfillment,
      landmark = "",
      items,
      simulate = false,
      directMomo = false,
    } = body;

    // Block simulated "free paid" orders in production
    if (
      simulate &&
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PUBLIC_DEV_SIMULATE_PAYMENTS !== "true"
    ) {
      return NextResponse.json(
        { error: "Simulated payments are disabled in production." },
        { status: 403 },
      );
    }

    // 1. Validation
    if (!shopId || !customerName?.trim() || !customerPhone?.trim()) {
      return NextResponse.json(
        { error: "Customer name, phone, and shop are required." },
        { status: 400 },
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Cart cannot be empty." },
        { status: 400 },
      );
    }

    const dbClient = getInsforgeAdminClient() ?? getInsforgeClient();

    // 2. Authoritative Price Calculation (Server-Side Price Validation)
    let authoritativeProducts: {
      id: string;
      name: string;
      priceGhs: number;
      inStock: boolean;
      shopId: string;
    }[] = [];

    if (isInsforgeConfigured() && dbClient) {
      const productIds = items.map((i) => i.productId);
      const { data, error } = await dbClient.database
        .from("products")
        .select("id, name, price_ghs, in_stock, shop_id")
        .in("id", productIds)
        .eq("shop_id", shopId);

      if (!error && data && data.length > 0) {
        authoritativeProducts = (data as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          name: String(row.name),
          priceGhs: Number(row.price_ghs),
          inStock: Boolean(row.in_stock),
          shopId: String(row.shop_id),
        }));
      }
    }

    // Fallback to seed only when DB is unconfigured or in dev demo
    if (
      authoritativeProducts.length === 0 &&
      (!isInsforgeConfigured() || process.env.NODE_ENV !== "production")
    ) {
      authoritativeProducts = seedProducts.map((p) => ({
        id: p.id,
        name: p.name,
        priceGhs: p.priceGhs,
        inStock: p.inStock,
        shopId: p.shopId,
      }));
    }

    // Consolidate duplicate product entries by ID
    const consolidatedMap = new Map<string, number>();
    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      consolidatedMap.set(
        item.productId,
        (consolidatedMap.get(item.productId) || 0) + qty,
      );
    }

    // Verify stock and compute total on server
    let serverTotalGhs = 0;
    const verifiedOrderItems: OrderItem[] = [];

    for (const [productId, qty] of consolidatedMap.entries()) {
      const match = authoritativeProducts.find((p) => p.id === productId);
      if (!match) {
        return NextResponse.json(
          { error: `Product ID ${productId} not found in this shop.` },
          { status: 400 },
        );
      }
      if (!match.inStock) {
        return NextResponse.json(
          { error: `"${match.name}" is currently out of stock.` },
          { status: 400 },
        );
      }
      serverTotalGhs += match.priceGhs * qty;
      verifiedOrderItems.push({
        productId: match.id,
        name: match.name,
        quantity: qty,
        unitPriceGhs: match.priceGhs,
      });
    }

    serverTotalGhs = Math.round(serverTotalGhs * 100) / 100;

    // 3. Generate Order and Payment References
    const orderId = crypto.randomUUID();
    const reference = `tosharp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    let orderNumber = 1;
    if (isInsforgeConfigured() && dbClient) {
      orderNumber = await nextDbOrderNumber(dbClient, shopId);
    } else {
      orderNumber = Math.floor(Math.random() * 90000) + 10000;
    }

    const orderRecord: Order = {
      id: orderId,
      shopId,
      orderNumber,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      fulfillment,
      landmark: fulfillment === "delivery" ? landmark.trim() : "Pickup",
      status: simulate ? "preparing" : "pending",
      paymentStatus: simulate ? "paid" : "pending",
      paymentMethod: simulate ? "simulated" : directMomo ? "momo_direct" : "mtn_momo",
      totalGhs: serverTotalGhs,
      items: verifiedOrderItems,
      createdAt: new Date().toISOString(),
    };

    // 4. Persist to PostgreSQL if configured
    if (isInsforgeConfigured() && dbClient) {
      const { error: orderError } = await dbClient.database.from("orders").insert([
        {
          id: orderRecord.id,
          shop_id: orderRecord.shopId,
          order_number: orderRecord.orderNumber,
          customer_name: orderRecord.customerName,
          customer_phone: orderRecord.customerPhone,
          fulfillment: orderRecord.fulfillment,
          landmark: orderRecord.landmark,
          status: orderRecord.status,
          payment_status: orderRecord.paymentStatus,
          payment_method: orderRecord.paymentMethod,
          total_ghs: orderRecord.totalGhs,
          items: orderRecord.items,
        },
      ]);

      if (orderError) {
        console.error("Order creation error:", orderError);
        if (process.env.NODE_ENV === "production") {
          return NextResponse.json(
            { error: "Could not create order in database." },
            { status: 500 },
          );
        }
      }

      const { error: paymentError } = await dbClient.database.from("payments").insert([
        {
          order_id: orderRecord.id,
          reference,
          amount_ghs: serverTotalGhs,
          status: simulate ? "success" : "pending",
          channel: simulate ? "simulated" : "mobile_money",
          paid_at: simulate ? new Date().toISOString() : null,
          metadata: {
            shopId: orderRecord.shopId,
            provider: directMomo ? "momo_direct" : "paystack",
            currency: "GHS",
            customerName: orderRecord.customerName,
            customerPhone: orderRecord.customerPhone,
            fulfillment,
          },
        },
      ]);

      if (paymentError) {
        console.error("Payment ledger error:", paymentError);
        if (process.env.NODE_ENV === "production") {
          return NextResponse.json(
            { error: "Could not initialize payment ledger." },
            { status: 500 },
          );
        }
      }
    }

    // 5. Simulated checkout, or Mobile Money sent straight to the shop.
    if (simulate || directMomo) {
      let payTo = seedShop.whatsappPhone;
      if (isInsforgeConfigured() && dbClient) {
        const { data } = await dbClient.database
          .from("shops")
          .select("whatsapp_phone, account_number, settlement_bank")
          .eq("id", shopId)
          .limit(1);
        const row = (data as Record<string, unknown>[] | null)?.[0];
        if (row) {
          payTo = shopMomoNumber({
            whatsappPhone: String(row.whatsapp_phone ?? payTo),
            accountNumber: (row.account_number as string) ?? undefined,
            settlementBank: (row.settlement_bank as string) ?? undefined,
          });
        }
      }

      return NextResponse.json({
        success: true,
        orderId: orderRecord.id,
        order: orderRecord,
        simulated: simulate,
        directMomo,
        payTo,
      });
    }

    // 6. Real Paystack Checkout (MoMo + Card) with 3% Platform Split
    const paystackSecret = getServerSecret("PAYSTACK_SECRET_KEY");
    if (!paystackSecret) {
      return NextResponse.json(
        { error: "Paystack secret key is not configured on the server." },
        { status: 500 },
      );
    }

    const reqOrigin = new URL(req.url).origin;
    const baseUrl = reqOrigin.includes("localhost") ? reqOrigin : getSiteUrl();
    const callbackUrl = `${baseUrl}/api/paystack/verify?reference=${encodeURIComponent(reference)}`;

    const cleanPhone = customerPhone.replace(/\D/g, "");
    const email = `${cleanPhone || "customer"}@customer.tosharp.app`;

    // Look up vendor's Paystack subaccount code for automatic 3% split settlement
    let subaccountCode: string | undefined;
    if (isInsforgeConfigured() && dbClient) {
      const { data: shopRow } = await dbClient.database
        .from("shops")
        .select("paystack_subaccount_code")
        .eq("id", shopId)
        .limit(1);
      const code = (shopRow?.[0] as Record<string, unknown> | undefined)
        ?.paystack_subaccount_code;
      if (typeof code === "string" && code.trim().length > 0) {
        subaccountCode = code.trim();
      }
    }

    const paystackPayload: Record<string, unknown> = {
      email,
      amount: Math.round(serverTotalGhs * 100), // Pesewas
      currency: "GHS",
      reference,
      callback_url: callbackUrl,
      channels: ["mobile_money", "card"],
      metadata: {
        orderId: orderRecord.id,
        shopId,
        customerName: orderRecord.customerName,
        customerPhone: orderRecord.customerPhone,
        fulfillment,
        landmark: orderRecord.landmark,
      },
    };

    if (subaccountCode) {
      paystackPayload.subaccount = subaccountCode;
    }

    const paystackRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(paystackPayload),
      },
    );

    const paystackData = await paystackRes.json();
    if (!paystackRes.ok || !paystackData.status) {
      return NextResponse.json(
        { error: paystackData.message || "Paystack initialization failed." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      authorizationUrl: paystackData.data.authorization_url,
      orderId: orderRecord.id,
      reference,
    });
  } catch (err) {
    console.error("Checkout route error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal checkout error" },
      { status: 500 },
    );
  }
}
