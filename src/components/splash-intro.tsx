"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const SESSION_KEY = "buy_sharp_intro_seen_v3";

export function SplashIntro() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(() => pathname === "/");
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || pathname !== "/") {
      setVisible(false);
      return;
    }

    setVisible(true);
    setExiting(false);
    const exitTimer = setTimeout(() => setExiting(true), 2200);
    const hideTimer = setTimeout(() => setVisible(false), 2700);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading Buy Sharp"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#0A0A0D] text-white transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting
          ? "pointer-events-none scale-[1.04] opacity-0 blur-[2px]"
          : "scale-100 opacity-100 blur-0"
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setExiting(true);
          setTimeout(() => setVisible(false), 250);
        }}
        className="absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-20 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-neutral-300 backdrop-blur-md transition hover:border-[#FF5C00]/60 hover:text-white"
      >
        Skip
      </button>
      <div
        aria-hidden="true"
        className="bg-grid-dark pointer-events-none absolute inset-0 opacity-50"
      />

      {/* Soft vignette + studio glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(0,0,0,0.72)_100%)]"
      />
      <div
        aria-hidden="true"
        className="animate-intro-glow pointer-events-none absolute left-1/2 top-[42%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5C00]/20 blur-[130px]"
      />

      {/* Stage */}
      <div className="relative flex h-72 w-full max-w-xl items-center justify-center px-6">
        {/* Floor track */}
        <div
          aria-hidden="true"
          className="absolute bottom-10 left-6 right-6 h-px rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-10 left-1/4 right-1/4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FF5C00]/65 to-transparent blur-[1px]"
        />

        {/* Soft ground shadow under cart */}
        <div
          aria-hidden="true"
          className="animate-cart-shadow pointer-events-none absolute bottom-8 left-1/2 h-3 w-24 -translate-x-1/2 rounded-[100%] bg-black/55 blur-[6px]"
        />

        <div className="animate-cart-rocket relative flex items-center justify-center">
          {/* Speed streaks (appear on launch) */}
          <div
            aria-hidden="true"
            className="animate-cart-streak pointer-events-none absolute -left-36 top-1/2 flex -translate-y-1/2 flex-col gap-2.5 opacity-0"
          >
            <span className="h-[3px] w-28 rounded-full bg-gradient-to-r from-transparent via-[#FF5C00] to-white" />
            <span className="ml-8 h-[2px] w-16 rounded-full bg-gradient-to-r from-transparent to-white/70" />
            <span className="ml-3 h-[3px] w-20 rounded-full bg-gradient-to-r from-transparent via-[#FF8A3D] to-[#FF5C00]" />
            <span className="ml-12 h-[2px] w-12 rounded-full bg-gradient-to-r from-transparent to-white/40" />
          </div>

          {/* Logo arcs into the cart */}
          <div className="animate-cart-logo-arc absolute -top-24 left-1/2 z-20 -translate-x-1/2">
            <div className="relative h-14 w-14 overflow-hidden rounded-2xl bg-[#111111] shadow-[0_0_36px_rgba(255,92,0,0.5)] ring-2 ring-white/85">
              <Image
                src="/images/buy-sharp-logo.jpg"
                alt="Buy Sharp"
                width={56}
                height={56}
                className="h-full w-full object-cover"
                priority
              />
              <span
                aria-hidden="true"
                className="animate-logo-sheen pointer-events-none absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-transparent"
              />
            </div>
          </div>

          {/* Dual impact rings */}
          <div
            aria-hidden="true"
            className="animate-cart-shockwave pointer-events-none absolute top-2 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full border-2 border-[#FF5C00] opacity-0"
          />
          <div
            aria-hidden="true"
            className="animate-cart-shockwave-late pointer-events-none absolute top-2 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full border border-white/50 opacity-0"
          />

          {/* Impact spark particles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-1/2 h-0 w-0"
          >
            <span className="animate-cart-spark-1 absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5C00] opacity-0" />
            <span className="animate-cart-spark-2 absolute h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0" />
            <span className="animate-cart-spark-3 absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF8A3D] opacity-0" />
            <span className="animate-cart-spark-4 absolute h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0" />
            <span className="animate-cart-spark-5 absolute h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5C00] opacity-0" />
          </div>

          {/* Cart body — squash on catch, tilt + launch */}
          <div className="animate-cart-spring relative z-10">
            <svg
              viewBox="0 0 132 104"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-28 w-32 drop-shadow-[0_14px_30px_rgba(255,92,0,0.28)]"
              aria-hidden="true"
            >
              <path
                d="M10 18H26L38 68H102L116 30H30"
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M32 32H113L101 65H40L32 32Z"
                fill="white"
                fillOpacity="0.12"
              />
              <path
                d="M36 45H108"
                stroke="white"
                strokeOpacity="0.35"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M39 55H104"
                stroke="#FF5C00"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <g className="animate-wheel-spin" style={{ transformOrigin: "48px 84px" }}>
                <circle
                  cx="48"
                  cy="84"
                  r="9"
                  fill="#18181B"
                  stroke="white"
                  strokeWidth="2.5"
                />
                <circle cx="48" cy="84" r="3" fill="#FF5C00" />
                <path
                  d="M48 76V80M48 88V92M40 84H44M52 84H56"
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
              <g className="animate-wheel-spin" style={{ transformOrigin: "94px 84px" }}>
                <circle
                  cx="94"
                  cy="84"
                  r="9"
                  fill="#18181B"
                  stroke="white"
                  strokeWidth="2.5"
                />
                <circle cx="94" cy="84" r="3" fill="#FF5C00" />
                <path
                  d="M94 76V80M94 88V92M86 84H90M98 84H102"
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Brand footer */}
      <div className="animate-intro-text mt-1 flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
            Buy <span className="text-[#FF5C00]">Sharp</span>
          </span>
          <span className="rounded-md border border-[#FF5C00]/40 bg-[#FF5C00]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#FF7A2F]">
            OS
          </span>
        </div>
        <p className="mt-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-neutral-400">
          Fast · Verified · Checkout
        </p>

        <div className="mt-5 h-[3px] w-44 overflow-hidden rounded-full bg-white/10">
          <div className="animate-intro-bar h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF5C00] via-[#FF8A3D] to-white" />
        </div>
      </div>
    </div>
  );
}
