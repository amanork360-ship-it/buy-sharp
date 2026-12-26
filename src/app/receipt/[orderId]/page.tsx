import type { Metadata } from "next";
import { ReceiptClient } from "@/components/receipt-client";

export const dynamic = "force-dynamic";

// Privacy-safe metadata: never leak customer names, phones, or landmarks to link scrapers.
export const metadata: Metadata = {
  title: "Verified Digital Receipt",
  description:
    "View your verified digital order receipt powered by Buy Sharp. Paid & confirmed in GHS.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    siteName: "Buy Sharp",
    title: "Verified Order Receipt · Buy Sharp",
    description:
      "Tap to view itemized order details, payment status, and printable PDF receipt.",
    images: [
      {
        url: "/images/og-buy-sharp.jpg",
        width: 1200,
        height: 630,
        alt: "Verified digital order receipt on Buy Sharp",
        type: "image/jpeg",
      },
      {
        url: "/images/og-square.png",
        width: 600,
        height: 600,
        alt: "Buy Sharp emblem",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Verified Order Receipt · Buy Sharp",
    description:
      "Tap to view itemized order details, payment status, and printable PDF receipt.",
    images: ["/images/og-buy-sharp.jpg"],
  },
};

export default async function ReceiptPage(
  props: PageProps<"/receipt/[orderId]">,
) {
  const { orderId } = await props.params;
  return <ReceiptClient orderId={orderId} />;
}
