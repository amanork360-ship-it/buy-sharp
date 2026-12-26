import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Buy Sharp — WhatsApp Commerce & MoMo Checkout",
    short_name: "Buy Sharp",
    description:
      "Modern WhatsApp Commerce & Mobile Money Checkout for ambitious businesses (GHS).",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F5F7",
    theme_color: "#FF5C00",
    orientation: "portrait",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/og-square.png",
        sizes: "600x600",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
