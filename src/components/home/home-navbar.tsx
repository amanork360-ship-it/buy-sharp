"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, Store, X } from "lucide-react";
import { BrandMark } from "@/components/home/brand-mark";

const NAV_LINKS = [
  { href: "#businesses", label: "Industries" },
  { href: "#simulator", label: "Live Simulator" },
  { href: "#gallery", label: "Showcase" },
  { href: "#how-it-works", label: "Platform" },
  { href: "#faq", label: "FAQ" },
];

export function HomeNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 text-[#111111] backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group shrink-0 focus:outline-none">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-[#111111]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/shop/amas-kitchen"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-[#111111] shadow-xs transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              <Store className="h-4 w-4 text-[#FF5C00]" />
              Live Demo
            </Link>
            <Link
              href="/signin"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-[#111111]"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-[#FF5C00] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#FF5C00]/20 transition hover:bg-[#E04E00]"
            >
              Sign Up
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <Link
            href="/signup"
            className="inline-flex items-center gap-1 rounded-xl bg-[#FF5C00] px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-[#FF5C00]/20 transition hover:bg-[#E04E00] sm:px-3.5 sm:text-sm lg:hidden"
          >
            Sign Up
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#111111] transition hover:bg-neutral-50 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-in max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-neutral-200 bg-white px-4 pb-5 pt-3 shadow-xl lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-[#FF5C00]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Link
              href="/shop/amas-kitchen"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm font-semibold text-[#111111] transition hover:bg-neutral-100"
            >
              <Store className="h-4 w-4 text-[#FF5C00]" />
              Try Live Demo
            </Link>
            <Link
              href="/signin"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] transition hover:bg-neutral-50"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#FF5C00] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#FF5C00]/20"
            >
              Sign Up Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
