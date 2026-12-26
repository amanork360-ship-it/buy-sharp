import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard-client";

export const metadata: Metadata = {
  title: "Vendor Dashboard",
  description:
    "Manage live orders, menu stock, WhatsApp receipts, customer records, and Paystack payouts on Buy Sharp.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    siteName: "Buy Sharp",
    title: "Vendor Dashboard · Buy Sharp",
    description:
      "Run your WhatsApp orders, stock counts, receipts, and payouts from one mobile-ready dashboard.",
    images: [
      {
        url: "/images/og-buy-sharp.jpg",
        width: 1200,
        height: 630,
        alt: "Buy Sharp vendor dashboard",
        type: "image/jpeg",
      },
    ],
  },
};

export default function DashboardPage() {
  return <DashboardClient />;
}
