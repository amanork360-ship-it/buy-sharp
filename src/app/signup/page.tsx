import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard-client";

const SIGNUP_TITLE = "Launch Your Storefront — Buy Sharp";
const SIGNUP_DESCRIPTION =
  "Create your Buy Sharp vendor account and launch your WhatsApp & Mobile Money storefront in minutes.";

export const metadata: Metadata = {
  title: "Sign Up",
  description: SIGNUP_DESCRIPTION,
  alternates: {
    canonical: "/signup",
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: "/signup",
    siteName: "Buy Sharp",
    title: SIGNUP_TITLE,
    description: SIGNUP_DESCRIPTION,
    images: [
      {
        url: "/images/og-buy-sharp.jpg",
        width: 1200,
        height: 630,
        alt: "Launch your Buy Sharp storefront",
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
    title: SIGNUP_TITLE,
    description: SIGNUP_DESCRIPTION,
    images: ["/images/og-buy-sharp.jpg"],
  },
};

export default function SignUpPage() {
  return <DashboardClient initialAuthMode="signup" />;
}
