import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TɔSharp",
    short_name: "TɔSharp",
    description:
      "WhatsApp Order-to-Receipt organizer for Ghana food vendors (GHS).",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#15803D",
    orientation: "portrait",
    icons: [
      {
        src: "/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
