const DEFAULT_SITE_URL = "https://buysharp.amanork360.workers.dev";

/**
 * Returns the canonical public base URL for Open Graph cards, canonical links,
 * and WhatsApp share URLs. Set NEXT_PUBLIC_APP_URL to your custom domain
 * (e.g. https://buysharp.app) to upgrade every link across the app at once.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const candidate = raw && raw.length > 0 ? raw : DEFAULT_SITE_URL;
  return candidate.replace(/\/+$/, "");
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalized}`;
}

/**
 * Social scrapers (WhatsApp, iMessage, X, Facebook, Telegram) ignore SVGs.
 * Returns a valid raster image URL, falling back to Buy Sharp's branded card.
 */
export function pickShareImage(
  candidate?: string | null,
  fallbackPath = "/images/og-buy-sharp.jpg",
): string {
  const trimmed = candidate?.trim();
  if (trimmed && !/\.svg(\?|#|$)/i.test(trimmed)) {
    return trimmed;
  }
  return fallbackPath;
}
