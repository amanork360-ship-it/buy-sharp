"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { GALLERY_MOMENTS } from "@/lib/home-data";

export function PhotoMasonryWall() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((i) =>
          i === null ? null : (i + 1) % GALLERY_MOMENTS.length,
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((i) =>
          i === null
            ? null
            : (i - 1 + GALLERY_MOMENTS.length) % GALLERY_MOMENTS.length,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex]);

  const activeMoment =
    activeIndex !== null ? GALLERY_MOMENTS[activeIndex] : null;

  return (
    <section
      id="gallery"
      className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            <Camera className="h-3.5 w-3.5" />
            Real-business photo gallery
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Moments that move local commerce.
          </h2>
          <p className="mt-2 text-base text-muted">
            Click any photograph to open the interactive showcase viewer and
            explore every corner of Buy Sharp commerce.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveIndex(0)}
          className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-white px-4 py-2 text-xs font-bold text-foreground shadow-sm transition hover:border-primary/40 hover:text-primary sm:self-auto"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Open Lightbox ({GALLERY_MOMENTS.length} photos)
        </button>
      </div>

      {/* Asymmetric Magazine Photo Wall */}
      <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-4 md:auto-rows-[185px] lg:auto-rows-[215px]">
        {GALLERY_MOMENTS.map((moment, idx) => (
          <button
            key={moment.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`group relative overflow-hidden rounded-[24px] bg-stone-200 text-left shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-primary ${moment.layoutClass}`}
          >
            <Image
              src={moment.image}
              alt={moment.imageAlt}
              fill
              className={`object-cover ${moment.objectPosition ?? "object-center"} transition duration-700 group-hover:scale-105`}
              sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-90 transition group-hover:opacity-100" />
            <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-foreground opacity-0 shadow-sm transition group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
            </span>
            <div className="absolute inset-x-4 bottom-4 text-white">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/90">
                <span className={`h-2 w-2 rounded-full ${moment.accent}`} />
                {moment.category}
              </span>
              <p className="mt-1 font-display text-sm font-bold leading-snug sm:text-base">
                {moment.title}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Interactive Lightbox Viewer */}
      {activeMoment && activeIndex !== null && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activeMoment.title}
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-stone-950 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-white/80">
                <span
                  className={`h-2 w-2 rounded-full ${activeMoment.accent}`}
                />
                <span>{activeMoment.category}</span>
                <span className="text-white/40">·</span>
                <span>
                  {activeIndex + 1} / {GALLERY_MOMENTS.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Photo */}
            <div className="relative flex min-h-[220px] flex-1 items-center justify-center bg-black sm:min-h-[380px] lg:min-h-[450px]">
              <Image
                src={activeMoment.image}
                alt={activeMoment.imageAlt}
                fill
                className="object-contain"
                sizes="100vw"
              />
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (activeIndex - 1 + GALLERY_MOMENTS.length) %
                      GALLERY_MOMENTS.length,
                  )
                }
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-white hover:text-black"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex + 1) % GALLERY_MOMENTS.length)
                }
                aria-label="Next photo"
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-white hover:text-black"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Caption + Thumbnails */}
            <div className="border-t border-white/10 bg-stone-950 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-5">
              <h3 className="font-display text-lg font-bold">
                {activeMoment.title}
              </h3>
              <p className="mt-1 max-w-3xl text-sm text-white/75">
                {activeMoment.caption}
              </p>

              <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-1">
                {GALLERY_MOMENTS.map((thumb, idx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View ${thumb.title}`}
                    className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl transition ${
                      idx === activeIndex
                        ? "ring-2 ring-emerald-400 opacity-100"
                        : "opacity-50 hover:opacity-90"
                    }`}
                  >
                    <Image
                      src={thumb.image}
                      alt={thumb.imageAlt}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
