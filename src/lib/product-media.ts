import type { Product } from "@/lib/types";

export const PRODUCT_POSTER_FALLBACK =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80";

export function isVideoProduct(product: Product): boolean {
  return Boolean(product.videoUrl);
}

export function productPoster(product: Product): string {
  return product.imageUrl || PRODUCT_POSTER_FALLBACK;
}

/** Pinterest rhythm: films run tall, stills alternate so the board never looks like a grid. */
export function boardAspect(product: Product, index: number): string {
  if (isVideoProduct(product)) return "aspect-[3/5]";
  if (index % 5 === 0) return "aspect-[3/4]";
  if (index % 3 === 0) return "aspect-[4/5]";
  return "aspect-square";
}

export type FilmTone = "warm" | "cool" | "fresh" | "bright" | "moody";
export type FilmOrientation = "portrait" | "landscape" | "square";

export type FilmFacts = {
  posterDataUrl: string;
  durationSec: number;
  aspect: number;
  orientation: FilmOrientation;
  tone: FilmTone;
};

const TONE_LINE: Record<FilmTone, string> = {
  warm: "warm light",
  cool: "cool light",
  fresh: "fresh color",
  bright: "bright, clean light",
  moody: "low, moody light",
};

/** Professional product line written from measurements taken off the file. */
export function describeFilm(
  facts: Pick<FilmFacts, "durationSec" | "orientation" | "tone">,
  name: string,
  category: string,
): string {
  const seconds = Math.max(1, Math.round(facts.durationSec || 1));
  const shape =
    facts.orientation === "portrait"
      ? "portrait"
      : facts.orientation === "landscape"
        ? "wide"
        : "square";
  return `A ${seconds}-second ${shape} film in ${TONE_LINE[facts.tone]}. ${name} is shown the way a customer meets it, ready to order from ${category}.`;
}

const TONE_SWATCH: Record<FilmTone, string> = {
  warm: "#c4622d",
  cool: "#6e8494",
  fresh: "#6d8a62",
  bright: "#d9d0c4",
  moody: "#3a342f",
};

const TONE_LABEL: Record<FilmTone, string> = {
  warm: "Warm light",
  cool: "Cool light",
  fresh: "Fresh color",
  bright: "Bright light",
  moody: "Moody light",
};

export type ShownFilm = {
  durationSec?: number;
  orientation?: FilmOrientation;
  tone?: FilmTone;
};

/** Prefer saved measurements, then the sentence written at upload time. */
export function shownFilm(product: Product): ShownFilm {
  const text = product.description.toLowerCase();
  const parsedSeconds = Number(text.match(/(\d+)-second/)?.[1] ?? 0);
  const orientation: FilmOrientation | undefined = product.videoOrientation
    ? product.videoOrientation
    : text.includes("portrait film")
      ? "portrait"
      : text.includes("wide film")
        ? "landscape"
        : text.includes("square film")
          ? "square"
          : undefined;
  const tone = product.videoTone
    ? product.videoTone
    : (Object.keys(TONE_LINE) as FilmTone[]).find((key) => text.includes(TONE_LINE[key]));
  return {
    durationSec: product.videoDurationSec || parsedSeconds || undefined,
    orientation,
    tone,
  };
}

export function toneSwatch(tone: FilmTone): string {
  return TONE_SWATCH[tone];
}

export function toneLabel(tone: FilmTone): string {
  return TONE_LABEL[tone];
}

export function frameLabel(orientation: FilmOrientation): string {
  if (orientation === "portrait") return "Portrait";
  if (orientation === "landscape") return "Wide";
  return "Square";
}

export function formatFilmLength(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function isGenericDescription(text: string): boolean {
  const value = text.trim().toLowerCase();
  return value.length === 0 || value === "available for order" || value === "short description...";
}
