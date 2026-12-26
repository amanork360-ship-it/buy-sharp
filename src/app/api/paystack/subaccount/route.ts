import { NextResponse } from "next/server";
import { getInsforgeAdminClient } from "@/lib/insforge-server";
import { isInsforgeConfigured } from "@/lib/insforge";
import { getServerSecret } from "@/lib/server-env";

const FALLBACK_GHANA_BANKS = [
  { name: "MTN Mobile Money", code: "MTN" },
  { name: "Telecel Cash (Vodafone)", code: "VOD" },
  { name: "AirtelTigo Money", code: "ATL" },
  { name: "GCB Bank", code: "GCB" },
  { name: "Ecobank Ghana", code: "ECO" },
  { name: "Fidelity Bank Ghana", code: "FID" },
  { name: "Stanbic Bank Ghana", code: "STB" },
  { name: "CalBank", code: "CAL" },
  { name: "Zenith Bank Ghana", code: "ZEN" },
];

/**
 * GET /api/paystack/subaccount
 * Returns Ghanaian banks and Mobile Money networks supported by Paystack.
 */
export async function GET() {
  const secret = getServerSecret("PAYSTACK_SECRET_KEY");
  if (!secret) {
    return NextResponse.json({ banks: FALLBACK_GHANA_BANKS });
  }

  try {
    const res = await fetch(
      "https://api.paystack.co/bank?country=ghana&currency=GHS",
      {
        headers: { Authorization: `Bearer ${secret}` },
      },
    );
    const json = await res.json();
    if (res.ok && json.status && Array.isArray(json.data)) {
      const banks = (json.data as Array<{ name: string; code: string; active?: boolean }>)
        .filter((b) => b.active !== false)
        .map((b) => ({ name: b.name, code: b.code }));
      return NextResponse.json({ banks });
    }
  } catch (err) {
    console.warn("Failed to fetch Paystack Ghana banks, using fallback:", err);
  }

  return NextResponse.json({ banks: FALLBACK_GHANA_BANKS });
}

/**
 * POST /api/paystack/subaccount
 * Creates a Paystack Subaccount for a vendor shop and stores the subaccount_code.
 */
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      shopId: string;
      businessName: string;
      settlementBank: string;
      accountNumber: string;
      percentageCharge?: number;
    };

    const { shopId, businessName, settlementBank, accountNumber } = body;
    // Platform commission is enforced server-side (3%)
    const percentageCharge = 3;

    if (!shopId || !businessName || !settlementBank || !accountNumber) {
      return NextResponse.json(
        { error: "shopId, businessName, settlementBank, and accountNumber are required." },
        { status: 400 },
      );
    }

    if (isInsforgeConfigured()) {
      const insforgeAdmin = getInsforgeAdminClient();
      if (!insforgeAdmin) {
        return NextResponse.json({ error: "Admin client unavailable" }, { status: 503 });
      }
      const { data: userData, error: userErr } = await insforgeAdmin.auth.getUser(token);
      if (userErr || !userData?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const { data: shopRow } = await insforgeAdmin.database
        .from("shops")
        .select("owner_id")
        .eq("id", shopId)
        .single();
      if (!shopRow || (shopRow as { owner_id: string | null }).owner_id !== userData.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const secret = getServerSecret("PAYSTACK_SECRET_KEY");
    if (!secret) {
      return NextResponse.json(
        { error: "PAYSTACK_SECRET_KEY is not configured on the server." },
        { status: 500 },
      );
    }

    // Create subaccount on Paystack
    const paystackRes = await fetch("https://api.paystack.co/subaccount", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        business_name: businessName.trim(),
        settlement_bank: settlementBank.trim(),
        account_number: accountNumber.trim(),
        percentage_charge: percentageCharge,
      }),
    });

    const paystackJson = await paystackRes.json();

    if (!paystackRes.ok || !paystackJson.status || !paystackJson.data?.subaccount_code) {
      return NextResponse.json(
        { error: paystackJson.message || "Paystack subaccount creation failed." },
        { status: 400 },
      );
    }

    const subaccountCode = String(paystackJson.data.subaccount_code);

    // Persist to InsForge shops table
    if (isInsforgeConfigured()) {
      const insforge = getInsforgeAdminClient();
      if (insforge) {
        const { error: dbErr } = await insforge.database
          .from("shops")
          .update({
            paystack_subaccount_code: subaccountCode,
            settlement_bank: settlementBank.trim(),
            account_number: accountNumber.trim(),
            platform_fee_pct: percentageCharge,
          })
          .eq("id", shopId);

        if (dbErr) {
          console.error("Failed to save subaccount_code to DB:", dbErr);
          return NextResponse.json(
            { error: "Paystack subaccount created, but failed to save to database." },
            { status: 500 },
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      subaccountCode,
      settlementBank: settlementBank.trim(),
      accountNumber: accountNumber.trim(),
    });
  } catch (err) {
    console.error("Subaccount creation error:", err);
    return NextResponse.json(
      { error: "Internal server error while creating subaccount." },
      { status: 500 },
    );
  }
}
