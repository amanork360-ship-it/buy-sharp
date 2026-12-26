"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Play,
  ReceiptText,
  Sparkles,
  Store,
} from "lucide-react";
import { HERO_MEDIA } from "@/lib/home-data";

export function HomeHero() {
  const [activeTile, setActiveTile] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveTile((prev) => (prev + 1) % HERO_MEDIA.tiles.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const currentTile = HERO_MEDIA.tiles[activeTile];

  return (
    <section className="relative overflow-hidden border-b border-neutral-200 bg-[#F5F5F7] text-[#111111]">
      {/* Subtle Light Architectural Grid & Soft Warm Accent Glow */}
      <div aria-hidden="true" className="bg-grid-light pointer-events-none absolute inset-0 opacity-75" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-80px] h-[500px] w-[500px] rounded-full bg-[#FF5C00]/10 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-[-100px] h-[380px] w-[380px] rounded-full bg-neutral-400/15 blur-[120px]"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Left Column — High-Contrast Minimalist Editorial Copy */}
        <div className="animate-fade-up min-w-0 lg:col-span-6">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111111] shadow-xs sm:gap-2.5 sm:px-3.5 sm:text-xs">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF5C00] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF5C00]" />
            </span>
            <span className="truncate">Buy Sharp OS · Built for Modern Commerce</span>
          </div>

          <h1 className="mt-5 font-display text-[2rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#111111] sm:mt-6 sm:text-5xl lg:text-[3.75rem]">
            Turn every{" "}
            <span className="relative inline-block text-[#FF5C00]">
              WhatsApp chat
              <svg
                aria-hidden="true"
                viewBox="0 0 260 12"
                className="absolute -bottom-1 left-0 h-2.5 w-full text-[#FF5C00]/35"
                fill="none"
              >
                <path
                  d="M2 9C68 2.5 188 2 258 8.5"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{" "}
            into verified revenue.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
            Clean, high-converting storefront links, instant MTN MoMo &amp;
            Telecel Cash checkout, live stock control, and automated digital
            receipts — engineered for ambitious modern merchants.
          </p>

          <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Link
              href="/signup"
              className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#FF5C00] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#FF5C00]/25 transition duration-300 hover:-translate-y-0.5 hover:bg-[#E04E00]"
            >
              <span
                aria-hidden="true"
                className="animate-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
              <span className="relative">Sign Up Free</span>
              <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/shop/amas-kitchen"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-3.5 text-sm font-bold text-[#111111] shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-[#111111]"
            >
              <Store className="h-4 w-4 text-[#FF5C00]" />
              Try Live Storefront
            </Link>
            <a
              href="#simulator"
              className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-neutral-700 transition hover:text-[#FF5C00]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] text-white">
                <Play className="h-3 w-3 fill-current" />
              </span>
              Interactive demo
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-neutral-200 pt-6 text-xs font-medium text-neutral-700 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#FF5C00]" />
              Zero buyer sign-up
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-[#FF5C00]" />
              MTN MoMo · Telecel · Cards
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ReceiptText className="h-4 w-4 text-[#FF5C00]" />
              Instant WhatsApp receipts
            </span>
          </div>

          {/* Interactive Live Spotlight Bar */}
          <div className="relative mt-7 flex w-full max-w-md items-center gap-3.5 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm transition hover:border-neutral-300">
            <span
              key={activeTile}
              aria-hidden="true"
              className="animate-spotlight-progress absolute inset-x-0 bottom-0 h-0.5 bg-[#FF5C00]"
            />
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-neutral-200">
              <Image
                src={currentTile.src}
                alt={currentTile.alt}
                fill
                className="object-cover transition-transform duration-500"
                sizes="48px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF5C00]">
                <Sparkles className="h-3 w-3" />
                Live · {currentTile.category}
              </p>
              <p className="truncate text-sm font-bold text-[#111111]">
                {currentTile.title}{" "}
                <span className="font-mono text-xs font-medium text-neutral-500">
                  · {currentTile.amount}
                </span>
              </p>
            </div>
            <a
              href="#businesses"
              className="shrink-0 rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#FF5C00]"
            >
              Inspect
            </a>
          </div>
        </div>

        {/* Right Column — Clean White & Jet-Black Studio Bento Showcase */}
        <div className="animate-fade-up lg:col-span-6" style={{ animationDelay: "120ms" }}>
          <div className="relative mx-auto max-w-xl lg:max-w-none">
            <div className="grid grid-cols-12 gap-3 sm:gap-4">
              {/* Primary Hero Real-World Portrait */}
              <div className="group relative col-span-12 aspect-[16/10] overflow-hidden rounded-[26px] border border-neutral-200 bg-white shadow-2xl shadow-black/10 sm:col-span-7 sm:aspect-[4/5]">
                <Image
                  src={HERO_MEDIA.primary.src}
                  alt={HERO_MEDIA.primary.alt}
                  fill
                  priority
                  className="object-cover object-center transition duration-700 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 58vw, 35vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/85 via-[#111111]/15 to-transparent" />

                {/* Floating Verified Telemetry Card */}
                <div className="animate-float-slow absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-2xl border border-neutral-200/80 bg-white/95 px-2.5 py-2 shadow-xl backdrop-blur-xl sm:left-4 sm:top-4 sm:gap-2.5 sm:px-3.5 sm:py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E8] text-[#FF5C00] sm:h-8 sm:w-8">
                    <BadgeCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[10.5px] font-bold text-[#111111] sm:text-[11px]">
                      Settled via MTN MoMo
                    </p>
                    <p className="truncate font-mono text-[9.5px] font-semibold text-neutral-500 sm:text-[10px]">
                      PAYSTACK_VERIFIED · 0.4s
                    </p>
                  </div>
                </div>

                {/* Bottom Caption */}
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF7A2F]">
                      {HERO_MEDIA.primary.label}
                    </p>
                    <p className="font-display text-lg font-bold leading-tight">
                      {HERO_MEDIA.primary.sublabel}
                    </p>
                  </div>
                  <Link
                    href="/shop/amas-kitchen"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF5C00] text-white shadow-lg transition hover:scale-105 hover:bg-[#E04E00]"
                    aria-label="Open Ama's Kitchen demo store"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Right Stacked Interactive Merchant Tiles */}
              <div className="col-span-12 grid grid-cols-3 gap-2 sm:col-span-5 sm:grid-cols-1 sm:gap-4">
                {HERO_MEDIA.tiles.map((tile, idx) => {
                  const isActive = idx === activeTile;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onMouseEnter={() => setActiveTile(idx)}
                      onFocus={() => setActiveTile(idx)}
                      onClick={() => setActiveTile(idx)}
                      className={`group relative aspect-[4/3] overflow-hidden rounded-[20px] text-left transition-all duration-300 sm:aspect-[16/10] ${
                        isActive
                          ? "ring-2 ring-[#FF5C00] ring-offset-2 ring-offset-[#F5F5F7] shadow-xl shadow-[#FF5C00]/15"
                          : "border border-neutral-200 bg-white shadow-sm hover:-translate-y-0.5 hover:shadow-md"
                      }`}
                    >
                      <Image
                        src={tile.src}
                        alt={tile.alt}
                        fill
                        className="object-cover object-center transition duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 33vw, 22vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/85 via-[#111111]/20 to-transparent" />
                      <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-1 text-white sm:inset-x-3">
                        <div className="min-w-0">
                          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#FF7A2F]">
                            {tile.category}
                          </p>
                          <p className="truncate font-display text-xs font-bold sm:text-sm">
                            {tile.title}
                          </p>
                        </div>
                        <span className="hidden shrink-0 rounded-md bg-white/95 px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111] shadow-xs sm:inline-block">
                          {tile.amount}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Floating Live Order Pill */}
            <div className="animate-float-delayed mt-3 flex w-full max-w-full items-center gap-3 rounded-2xl border border-neutral-800 bg-[#111111] px-4 py-3 text-white shadow-2xl sm:absolute sm:-bottom-5 sm:left-3 sm:mt-0 sm:inline-flex sm:w-auto lg:-left-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5C00] text-white">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  Order #042 · Confirmed
                  <Activity className="h-3 w-3 text-[#FF5C00]" />
                </p>
                <p className="font-mono text-[11px] text-neutral-300">
                  2x Jollof &amp; Chicken · GHS 122.00
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
