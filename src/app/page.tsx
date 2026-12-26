import type { Metadata } from "next";
import { HomeClient } from "@/components/home/home-client";

const HOME_TITLE = "Buy Sharp — Turn WhatsApp Chats into Paid Orders";
const HOME_DESCRIPTION =
  "Share one clean storefront link, collect MTN MoMo or Card upfront, and send instant WhatsApp receipts & rider notes.";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: "/",
    siteName: "Buy Sharp",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [
      {
        url: "/images/og-buy-sharp.jpg",
        width: 1200,
        height: 630,
        alt: "Buy Sharp — WhatsApp commerce and Mobile Money checkout storefronts",
        type: "image/jpeg",
      },
      {
        url: "/images/og-square.png",
        width: 600,
        height: 600,
        alt: "Buy Sharp logo",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ["/images/og-buy-sharp.jpg"],
  },
};

export default function HomePage() {
  return <HomeClient />;
}
