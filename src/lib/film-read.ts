import type { FilmFacts, FilmTone } from "@/lib/product-media";

/** Read length, shape, light, and a poster still from a video file the owner just picked. */
export function readFilmFile(file: File): Promise<FilmFacts> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that video."));
    };

    const finish = () => {
      const vw = video.videoWidth || 720;
      const vh = video.videoHeight || 1280;
      const width = 720;
      const height = Math.max(1, Math.round(width * (vh / vw)));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx?.drawImage(video, 0, 0, width, height);
      const aspect = vh / vw;
      const orientation =
        aspect > 1.12 ? "portrait" : aspect < 0.9 ? "landscape" : "square";
      URL.revokeObjectURL(url);
      resolve({
        posterDataUrl: canvas.toDataURL("image/jpeg", 0.82),
        durationSec: Number.isFinite(video.duration) ? video.duration : 0,
        aspect,
        orientation,
        tone: ctx ? toneFrom(ctx, width, height) : "bright",
      });
    };

    video.onerror = fail;
    video.onloadeddata = () => {
      const duration = video.duration;
      const mark = Number.isFinite(duration)
        ? Math.min(0.5, Math.max(0.12, duration / 3))
        : 0;
      if (mark > 0) {
        try {
          video.currentTime = mark;
          return;
        } catch {
          finish();
        }
      }
      finish();
    };
    video.onseeked = finish;
  });
}

function toneFrom(ctx: CanvasRenderingContext2D, width: number, height: number): FilmTone {
  let pixels: Uint8ClampedArray;
  try {
    pixels = ctx.getImageData(0, 0, width, height).data;
  } catch {
    return "bright";
  }
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  const stride = Math.max(16, Math.floor(pixels.length / 8000 / 4) * 4);
  for (let i = 0; i < pixels.length; i += stride) {
    r += pixels[i];
    g += pixels[i + 1];
    b += pixels[i + 2];
    n += 1;
  }
  if (!n) return "bright";
  r /= n;
  g /= n;
  b /= n;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  if (light < 72) return "moody";
  if (g > r + 12 && g >= b) return "fresh";
  if (b > r + 12 && b > g) return "cool";
  if (r > b + 18) return "warm";
  if (light > 185) return "bright";
  return "warm";
}
