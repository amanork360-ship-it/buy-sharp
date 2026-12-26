"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  MapPin,
  MessageCircle,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import {
  BUSINESS_SHOWCASES,
  SHOWCASE_CATEGORIES,
  type BusinessCategory,
  type BusinessShowcase,
} from "@/lib/home-data";
import { formatGhs } from "@/lib/format";

export function BusinessShowcaseSection() {
  const [category, setCategory] = useState<BusinessCategory>("All");
  const [selected, setSelected] = useState<BusinessShowcase | null>(null);

  const filtered = useMemo(() => {
    if (category === "All") return BUSINESS_SHOWCASES;
    return BUSINESS_SHOWCASES.filter((item) => item.category === category);
  }, [category]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section
      id="businesses"
      className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Built for real shops
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Every business looks sharper on Buy Sharp.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Filter by industry to explore how food vendors, boutiques, bakeries,
            beauty studios, tech stores, and home &amp; gift shops showcase products and
            collect paid orders.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-muted shadow-sm lg:self-auto">
          Showing{" "}
          <span className="font-bold text-foreground">{filtered.length}</span>{" "}
          of {BUSINESS_SHOWCASES.length} real-business previews
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        className="scrollbar-none -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
        role="tablist"
        aria-label="Filter businesses by category"
      >
        {SHOWCASE_CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                active
                  ? "bg-[#111111] text-white shadow-md shadow-black/15"
                  : "border border-border bg-white text-foreground/80 hover:border-[#FF5C00]/50 hover:text-[#FF5C00]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Showcase Card Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((biz) => {
          const isLive = Boolean(biz.liveSlug);
          return (
            <article
              key={biz.id}
              onClick={() => setSelected(biz)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(biz);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Preview ${biz.title}`}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-[22px] border border-border bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#FF5C00]/45 hover:shadow-2xl hover:shadow-black/10 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
                <Image
                  src={biz.image}
                  alt={biz.imageAlt}
                  fill
                  className="object-cover object-top transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span
                  className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
                    isLive
                      ? "bg-[#FF5C00] text-white"
                      : "bg-white/95 text-foreground"
                  }`}
                >
                  {isLive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  )}
                  {biz.badge}
                </span>
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  <MapPin className="h-3 w-3" />
                  {biz.city}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                  {biz.category}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-foreground transition group-hover:text-primary">
                  {biz.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                  {biz.tagline}
                </p>

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-background px-3 py-2 text-xs">
                    <span className="truncate font-medium text-foreground/80">
                      {biz.sampleOrder}
                    </span>
                    <span className="shrink-0 font-bold text-primary">
                      {formatGhs(biz.sampleTotalGhs)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-bold text-foreground/75">
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5 text-[#FF5C00]" />
                      {biz.paymentTag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary transition group-hover:translate-x-0.5">
                      Preview
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Interactive Preview Modal */}
      {selected && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="showcase-modal-title"
          onClick={() => setSelected(null)}
        >
          <div
            className="animate-slide-up relative grid max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px] md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-foreground shadow-md transition hover:bg-background"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative aspect-[4/3] md:col-span-5 md:aspect-auto">
              <Image
                src={selected.image}
                alt={selected.imageAlt}
                fill
                className="object-cover object-top"
                sizes="(max-width: 768px) 100vw, 40vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF7A2F]">
                  {selected.category} · {selected.city}
                </p>
                <p className="mt-0.5 font-display text-xl font-bold">
                  {selected.title}
                </p>
              </div>
            </div>

            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-7 md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
                {selected.badge}
              </span>
              <h3
                id="showcase-modal-title"
                className="mt-3 font-display text-2xl font-extrabold text-foreground"
              >
                {selected.tagline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {selected.description}
              </p>

              {/* Sample Order Receipt Snapshot */}
              <div className="mt-5 rounded-2xl border border-border bg-background p-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
                  <span className="inline-flex items-center gap-1.5 text-primary">
                    <MessageCircle className="h-3.5 w-3.5" />
                    Sample WhatsApp Receipt
                  </span>
                  <span>{selected.paymentTag}</span>
                </div>
                <ul className="mt-3 space-y-2 border-b border-border pb-3 text-sm">
                  {selected.items.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-foreground">
                        {item.qty}× {item.name}
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatGhs(item.qty * item.priceGhs)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">
                    Total Paid
                  </span>
                  <span className="font-display text-lg font-extrabold text-primary">
                    {formatGhs(selected.sampleTotalGhs)}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/shop/amas-kitchen"
                  onClick={() => setSelected(null)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white shadow-md shadow-primary/20 transition hover:bg-primary-dark"
                >
                  <Store className="h-4 w-4" />
                  {selected.liveSlug
                    ? "Open Live Storefront"
                    : "Try Live Demo Store"}
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setSelected(null)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-5 py-3 text-sm font-bold text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  Launch Your Shop
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              {!selected.liveSlug && (
                <p className="mt-3 text-center text-[11px] text-muted">
                  Illustrative template preview. Launch your own shop inside the
                  Vendor Dashboard or test Ama&apos;s Kitchen live.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
