import { NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/paystack";

/**
 * Paystack redirect/callback stub. In production, create the paid order server-side
 * (InsForge admin client) from metadata, then redirect to /receipt/[orderId].
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!reference) {
    return NextResponse.redirect(`${appUrl}/?pay=missing_ref`);
  }

  try {
    const data = await verifyTransaction(reference);
    if (data.status !== "success") {
      return NextResponse.redirect(`${appUrl}/?pay=failed`);
    }

    // Without InsForge, we cannot persist the order from this server callback into
    // the browser's localStorage. Clients using Simulate Payment create orders client-side.
    // When InsForge is wired, insert the order here and redirect to its receipt.
    return NextResponse.redirect(
      `${appUrl}/?pay=verified&ref=${encodeURIComponent(reference)}`,
    );
  } catch {
    return NextResponse.redirect(`${appUrl}/?pay=error`);
  }
}
