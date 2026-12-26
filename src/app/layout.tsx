import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { SplashIntro } from "@/components/splash-intro";
import { ToastProvider } from "@/components/toast-provider";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SITE_URL = getSiteUrl();
const DEFAULT_TITLE = "Buy Sharp — Modern WhatsApp Commerce & MoMo Checkout";
const DEFAULT_DESCRIPTION =
  "Clean, high-converting storefronts turning WhatsApp chats into verified Mobile Money checkouts, live inventory & instant digital receipts.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s · Buy Sharp",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: "Buy Sharp",
  keywords: [
    "Buy Sharp",
    "WhatsApp commerce Ghana",
    "Mobile Money checkout",
    "Paystack Ghana storefront",
    "MTN MoMo orders",
    "digital receipts Ghana",
  ],
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: "/",
    siteName: "Buy Sharp",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: "/images/og-buy-sharp.jpg",
        width: 1200,
        height: 630,
        alt: "Buy Sharp — Turn WhatsApp chats into paid, verified orders",
        type: "image/jpeg",
      },
      {
        url: "/images/og-square.png",
        width: 600,
        height: 600,
        alt: "Buy Sharp brand emblem",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ["/images/og-buy-sharp.jpg"],
  },
  icons: {
    icon: [
      { url: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/images/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Buy Sharp",
  },
};

export const viewport: Viewport = {
  themeColor: "#FF5C00",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-dvh flex flex-col overflow-x-clip bg-background font-sans text-foreground selection:bg-[#FF5C00]/15 selection:text-[#111111]">
        <ToastProvider>
          <SplashIntro />
          {children}
          <ServiceWorkerRegister />
        </ToastProvider>
      </body>
    </html>
  );
}
