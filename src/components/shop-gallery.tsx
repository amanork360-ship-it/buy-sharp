"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Heart, Play, Plus, ShoppingBag, Volume2, VolumeX, X } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { launchFlyToCart } from "@/components/ui/motion-add-to-basket";
import { formatGhs } from "@/lib/format";
import {
  boardAspect,
  formatFilmLength,
  frameLabel,
  isVideoProduct,
  productPoster,
  shownFilm,
  toneLabel,
  toneSwatch,
} from "@/lib/product-media";
import type { Product, Shop } from "@/lib/types";

type Mode = "board" | "shorts";

const CHIP_SPOTS = [
  "left-[8%] top-[42%]",
  "right-[8%] top-[62%]",
  "left-[18%] bottom-[22%]",
];

export function ShopGallery({
  shop,
  products,
}: {
  shop: Shop;
  products: Product[];
}) {
  const { add, qtyOf } = useCart();
  const [mode, setMode] = useState<Mode>("board");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Product | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);
    return ["All", ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = category === "All" || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, category, query]);

  const films = useMemo(
    () => [...filtered].sort((a, b) => Number(isVideoProduct(b)) - Number(isVideoProduct(a))),
    [filtered],
  );
  const featured = films[0] ?? null;
  // Products that rotate through the big showcase (in-stock first, max 6).
  const showcase = useMemo(
    () =>
      [...filtered]
        .sort((a, b) => Number(b.inStock) - Number(a.inStock))
        .slice(0, 6),
    [filtered],
  );
  const room = filtered.find((p) => p.id === roomId) ?? null;

  function toggleSave(id: string) {
    setSaved((current) => ({ ...current, [id]: !current[id] }));
  }

  return (
    <div className="space-y-5">
      <div className="px-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#9a8f84]">{shop.name}</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <h2 className="max-w-xl font-display text-[1.85rem] font-semibold leading-[1.05] tracking-tight text-[#1c1917] sm:text-4xl">
            Walk through what&apos;s selling
          </h2>
        </div>
      </div>

      <label className="relative block">
        <span className="sr-only">Search products</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the shop"
          className="h-11 w-full rounded-full border border-black/5 bg-white px-4 text-sm text-[#1c1917] shadow-sm outline-none placeholder:text-[#a3988d] focus:border-[#1c1917]/20"
        />
      </label>

      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {categories.map((c) => {
          const on = category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCategory(c);
                setRoomId(null);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                on ? "bg-[#1c1917] text-white" : "bg-white text-[#5c564f] shadow-sm ring-1 ring-black/5"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {room ? (
        <RoomWalk
          product={room}
          pins={filtered.filter((p) => p.id !== room.id && p.category === room.category).slice(0, 3)}
          categories={categories.filter((c) => c !== "All")}
          onBack={() => setRoomId(null)}
          onOpen={setActive}
          onCategory={(next) => {
            setCategory(next);
            const first = products.find((p) => p.category === next);
            setRoomId(first?.id ?? null);
          }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="Nothing in this view" body="Try another category or clear the search." />
      ) : (
        <>
          {featured ? (
            <HeroCarousel
              key={`${category}|${query}`}
              slides={showcase}
              onOpen={setActive}
            />
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {filtered.map((product, index) => (
              <BoardTile
                key={product.id}
                product={product}
                index={index}
                saved={Boolean(saved[product.id])}
                onSave={() => toggleSave(product.id)}
                onOpen={() => (isVideoProduct(product) ? setRoomId(product.id) : setActive(product))}
                qty={qtyOf(product.id)}
                onAdd={() => add(product.id)}
              />
            ))}
          </div>
        </>
      )}

      {active ? (
        <ProductSheet
          product={active}
          siblings={filtered.filter((p) => p.id !== active.id && p.category === active.category).slice(0, 6)}
          qty={qtyOf(active.id)}
          saved={Boolean(saved[active.id])}
          onSave={() => toggleSave(active.id)}
          onClose={() => setActive(null)}
          onOpen={setActive}
          onAdd={() => add(active.id)}
        />
      ) : null}
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3.5 py-2 text-xs font-bold ${active ? "bg-[#1c1917] text-white" : "text-[#6f675f]"}`}
    >
      {children}
    </button>
  );
}

function HeroCard({
  product,
  pieceCount,
  pins,
  saved,
  onSave,
  onOpen,
  onPin,
}: {
  product: Product;
  pieceCount: number;
  pins: Product[];
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
  onPin: (product: Product) => void;
}) {
  const film = shownFilm(product);
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[#e7e1d8] shadow-sm">
      <button type="button" onClick={onOpen} className="relative block aspect-[4/5] w-full sm:aspect-[16/11]" aria-label={`Open ${product.name}`}>
        <MediaFill product={product} playing={isVideoProduct(product)} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
      </button>
      {film.durationSec ? (
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white backdrop-blur">
          {formatFilmLength(film.durationSec)}
        </span>
      ) : null}
      <button
        type="button"
        onClick={onSave}
        aria-label={saved ? "Unsave" : "Save"}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1c1917] shadow-sm"
      >
        <Heart className={`h-4 w-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
      </button>
      {pins.map((pin, index) => (
        <button
          key={pin.id}
          type="button"
          onClick={() => onPin(pin)}
          className={`absolute ${CHIP_SPOTS[index] ?? CHIP_SPOTS[0]} hidden max-w-[46%] items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 text-left shadow-md backdrop-blur sm:flex`}
        >
          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[#e7e1d8]">
            <Image src={productPoster(pin)} alt="" fill className="object-cover" sizes="32px" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-[#1c1917]">{pin.name}</span>
            <span className="block text-[11px] font-bold text-[#1c1917]">{formatGhs(pin.priceGhs)}</span>
          </span>
        </button>
      ))}
      <button type="button" onClick={onOpen} className="absolute bottom-0 left-0 right-0 p-4 text-left sm:p-6">
        <p className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">{product.name}</p>
        <p className="mt-1 text-sm text-white/80">
          {pieceCount} {pieceCount === 1 ? "piece" : "pieces"} to explore
        </p>
      </button>
    </div>
  );
}

const SLIDE_MS = 4500;

/** Big auto-rotating product showcase with cross-fade + slow zoom motion. */
function HeroCarousel({
  slides,
  onOpen,
}: {
  slides: Product[];
  onOpen: (product: Product) => void;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, count, paused]);

  if (count === 0) return null;
  const current = slides[Math.min(index, count - 1)];

  function go(next: number) {
    setIndex(((next % count) + count) % count);
  }

  return (
    <div
      className="relative overflow-hidden rounded-[32px] bg-[#1c1917] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        setPaused(false);
        if (start === null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="relative h-[230px] w-full sm:h-[290px] lg:h-[310px]">
        {slides.map((p, i) => {
          const on = i === index;
          return (
            <button
              key={p.id}
              type="button"
              tabIndex={on ? 0 : -1}
              aria-hidden={!on}
              onClick={() => onOpen(p)}
              aria-label={`View ${p.name}`}
              className={`absolute inset-0 block overflow-hidden transition-opacity duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                on ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
              }`}
            >
              {/* Soft ambient blurred fill so any aspect ratio looks studio-framed */}
              <Image
                src={productPoster(p)}
                alt=""
                fill
                aria-hidden="true"
                sizes="(min-width: 640px) 700px, 100vw"
                className="scale-110 object-cover opacity-45 blur-2xl"
              />
              <span
                key={on ? `on-${index}` : "off"}
                className={`absolute inset-0 flex items-center justify-center p-4 pb-16 sm:p-6 sm:pb-18 ${on ? "animate-hero-kenburns" : ""}`}
              >
                <span className="relative h-full w-full">
                  <Image
                    src={productPoster(p)}
                    alt={p.name}
                    fill
                    priority={i === 0}
                    sizes="(min-width: 640px) 700px, 100vw"
                    className="object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
                  />
                </span>
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/25" />
            </button>
          );
        })}

        {/* Story-style progress bars */}
        {count > 1 ? (
          <div className="absolute left-4 right-4 top-4 z-20 flex gap-1.5">
            {slides.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${p.name}`}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <span
                  key={i === index ? `bar-${index}` : `bar-${i}`}
                  className={`block h-full origin-left rounded-full bg-white ${
                    i < index ? "scale-x-100" : i === index ? "animate-hero-progress" : "scale-x-0"
                  }`}
                  style={
                    i === index
                      ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }
                      : undefined
                  }
                />
              </button>
            ))}
          </div>
        ) : null}

        {/* Caption slides up with each product */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 p-5 sm:p-7">
          <div key={current.id} className="animate-hero-caption">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/70">
              {current.category}
            </p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              {current.name}
            </p>
            <p className="mt-2 inline-flex rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-[#1c1917]">
              {formatGhs(current.priceGhs)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BoardTile({
  product,
  index,
  saved,
  onSave,
  onOpen,
  qty,
  onAdd,
}: {
  product: Product;
  index: number;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
  qty: number;
  onAdd: () => void;
}) {
  const film = isVideoProduct(product);
  const facts = shownFilm(product);
  const [pop, setPop] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  return (
    <article className="group">
      <div
        ref={cardRef}
        className="relative aspect-square overflow-hidden rounded-[22px] bg-[#faf8f5] shadow-sm ring-1 ring-black/5 transition-shadow duration-200 group-hover:shadow-md"
      >
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 p-3 pb-14"
          aria-label={`Open ${product.name}`}
        >
          <span className="relative block h-full w-full">
            <Image
              src={productPoster(product)}
              alt={product.name}
              fill
              sizes="(min-width: 640px) 240px, 50vw"
              className="object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          </span>
        </button>
        <button
          type="button"
          onClick={onSave}
          aria-label={saved ? "Unsave" : "Save"}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1c1917] shadow-sm"
        >
          <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>
        {film ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold tabular-nums text-white backdrop-blur">
            <Play className="h-3 w-3 fill-white" />
            {facts.durationSec ? formatFilmLength(facts.durationSec) : "Film"}
          </span>
        ) : null}
        {!product.inStock ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold">Sold out</span>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onOpen}
          className="absolute bottom-2.5 left-2.5 right-12 flex min-w-0 flex-col rounded-2xl bg-white/95 px-3 py-1.5 text-left shadow-sm backdrop-blur"
        >
          <span className="truncate text-[12px] font-semibold text-[#1c1917]">{product.name}</span>
          <span className="text-[12px] font-bold text-[#1c1917]">{formatGhs(product.priceGhs)}</span>
        </button>
        {product.inStock ? (
          <button
            type="button"
            onClick={(e) => {
              const rect = cardRef.current?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
              void launchFlyToCart({
                imageSrc: productPoster(product),
                fromRect: rect,
              });
              onAdd();
              setPop((n) => n + 1);
            }}
            aria-label={`Add ${product.name} to cart`}
            className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#FF5C00] text-white shadow-[0_6px_16px_-4px_rgba(255,92,0,0.6)] transition-transform duration-200 active:scale-90"
          >
            <span key={pop} className={pop ? "animate-add-pop" : ""}>
              <Plus className="h-4 w-4" strokeWidth={3} />
            </span>
            {qty > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1c1917] px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
                {qty}
              </span>
            ) : null}
          </button>
        ) : null}
      </div>
    </article>
  );
}

function RoomWalk({
  product,
  pins,
  categories,
  onBack,
  onOpen,
  onCategory,
}: {
  product: Product;
  pins: Product[];
  categories: string[];
  onBack: () => void;
  onOpen: (product: Product) => void;
  onCategory: (category: string) => void;
}) {
  const facts = shownFilm(product);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c1917] shadow-sm ring-1 ring-black/5"
          aria-label="Back to the board"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-[#1c1917]">{product.category}</p>
          <p className="text-xs text-[#6f675f]">{pins.length + 1} pieces in this corner</p>
        </div>
      </div>
      <div className="relative overflow-hidden rounded-[32px] bg-[#1c1917]">
        <div className="relative aspect-[4/5] sm:aspect-[5/4]">
          <MediaFill product={product} playing={isVideoProduct(product)} />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />
          {facts.durationSec ? (
            <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white backdrop-blur">
              {formatFilmLength(facts.durationSec)}
            </span>
          ) : null}
          {pins.map((pin, index) => (
            <button
              key={pin.id}
              type="button"
              onClick={() => onOpen(pin)}
              className={`absolute ${CHIP_SPOTS[index]} flex max-w-[58%] items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 text-left shadow-lg backdrop-blur`}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#1c1917]" />
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-semibold text-[#1c1917]">{pin.name}</span>
                <span className="block text-[11px] text-[#5c564f]">{formatGhs(pin.priceGhs)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9a8f84]">
          Piece 01 / {String(pins.length + 1).padStart(2, "0")}
        </p>
        <h3 className="mt-1 font-display text-4xl font-semibold tracking-tight text-[#1c1917]">{product.name}</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5c564f]">{product.description}</p>
      </div>
      {categories.length > 1 ? (
        <div className="flex gap-4 overflow-x-auto border-t border-black/5 pt-3">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onCategory(item)}
              className={`shrink-0 pb-1 text-sm font-semibold ${
                item === product.category ? "border-b-2 border-[#1c1917] text-[#1c1917]" : "text-[#9a8f84]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1917] py-3.5 text-sm font-bold text-white"
      >
        <ShoppingBag className="h-4 w-4" />
        View {product.name}
      </button>
    </div>
  );
}

function ShortsFeed({
  films,
  onOpen,
}: {
  films: Product[];
  onOpen: (product: Product) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    const next = Math.round(el.scrollTop / Math.max(el.clientHeight, 1));
    setIndex(Math.min(films.length - 1, Math.max(0, next)));
  }

  return (
    <div className="relative">
      <div
        ref={scroller}
        onScroll={onScroll}
        className="h-[calc(100dvh-12.5rem)] snap-y snap-mandatory overflow-y-auto rounded-[28px] bg-black sm:mx-auto sm:h-[78vh] sm:max-w-md"
      >
        {films.map((product, i) => (
          <ShortSlide
            key={product.id}
            product={product}
            active={i === index}
            muted={muted}
            countLabel={`${i + 1} / ${films.length}`}
            onToggleMute={() => setMuted((value) => !value)}
            onOpen={() => onOpen(product)}
          />
        ))}
      </div>
    </div>
  );
}

function ShortSlide({
  product,
  active,
  muted,
  countLabel,
  onToggleMute,
  onOpen,
}: {
  product: Product;
  active: boolean;
  muted: boolean;
  countLabel: string;
  onToggleMute: () => void;
  onOpen: () => void;
}) {
  const { add } = useCart();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const facts = shownFilm(product);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = muted;
    if (active) {
      void el.play().catch(() => undefined);
    } else {
      el.pause();
      setProgress(0);
    }
  }, [active, muted]);

  return (
    <section className="relative h-full snap-start snap-always">
      <video
        ref={videoRef}
        src={product.videoUrl}
        poster={productPoster(product)}
        muted={muted}
        loop
        playsInline
        onTimeUpdate={(event) => {
          const el = event.currentTarget;
          if (!el.duration) return;
          setProgress(el.currentTime / el.duration);
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-x-0 top-0 h-1 bg-white/20">
        <div className="h-full bg-white" style={{ width: `${Math.min(100, progress * 100)}%` }} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
      <div className="absolute right-3 top-4 flex flex-col items-end gap-2">
        <span className="rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">{countLabel}</span>
        <button
          type="button"
          onClick={onToggleMute}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
          aria-label={muted ? "Unmute" : "Mute"}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
      <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-4 pb-5">
        <button type="button" onClick={onOpen} className="min-w-0 text-left">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">{product.category}</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">{product.name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-white/80">{product.description}</p>
          {facts.durationSec ? (
            <p className="mt-2 text-[11px] font-semibold text-white/70">{formatFilmLength(facts.durationSec)}</p>
          ) : null}
        </button>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-[#1c1917]">{formatGhs(product.priceGhs)}</span>
          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => add(product.id)}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1c1917] text-white shadow-lg disabled:opacity-40"
            aria-label={`Add ${product.name}`}
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}

function ProductSheet({
  product,
  siblings,
  qty,
  saved,
  onSave,
  onClose,
  onOpen,
  onAdd,
}: {
  product: Product;
  siblings: Product[];
  qty: number;
  saved: boolean;
  onSave: () => void;
  onClose: () => void;
  onOpen: (product: Product) => void;
  onAdd: () => void;
}) {
  const film = isVideoProduct(product);
  const facts = shownFilm(product);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button type="button" aria-label="Close product" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#f6f3ee] shadow-2xl sm:rounded-[28px]">
        <div className="relative aspect-[4/5] shrink-0 bg-[#1c1917] sm:aspect-[5/4]">
          <MediaFill product={product} playing={film} />
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1c1917]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1c1917]">
              Product details
            </p>
            <button
              type="button"
              onClick={onSave}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1c1917]"
              aria-label={saved ? "Unsave" : "Save"}
            >
              <Heart className={`h-4 w-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            </button>
          </div>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9a8f84]">{product.category}</p>
              <h3 className="mt-1 font-display text-[1.7rem] font-semibold leading-tight tracking-tight text-[#1c1917]">
                {product.name}
              </h3>
            </div>
            <p className="shrink-0 font-display text-xl font-semibold text-[#1c1917]">{formatGhs(product.priceGhs)}</p>
          </div>
          <p className="text-sm leading-relaxed text-[#5c564f]">{product.description}</p>
          {facts.tone || facts.durationSec || facts.orientation ? (
            <div className="space-y-3">
              {facts.tone ? (
                <div className="flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full ring-2 ring-white" style={{ background: toneSwatch(facts.tone) }} />
                  <span className="text-sm font-medium text-[#1c1917]">{toneLabel(facts.tone)}</span>
                </div>
              ) : null}
              <div className="grid grid-cols-3 gap-2">
                <SpecPill label="Length" value={facts.durationSec ? formatFilmLength(facts.durationSec) : "—"} />
                <SpecPill label="Frame" value={facts.orientation ? frameLabel(facts.orientation) : "—"} />
                <SpecPill label="Light" value={facts.tone ? toneLabel(facts.tone).split(" ")[0] : "—"} />
              </div>
              <p className="text-[11px] text-[#9a8f84]">Read from the uploaded film. Not a measured product size.</p>
            </div>
          ) : null}
          {siblings.length > 0 ? (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a8f84]">Also in this corner</p>
              <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
                {siblings.map((item) => (
                  <button key={item.id} type="button" onClick={() => onOpen(item)} className="w-24 shrink-0 text-left">
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#e7e1d8]">
                      <Image src={productPoster(item)} alt="" fill className="object-cover" sizes="96px" />
                    </span>
                    <span className="mt-1 block truncate text-[11px] font-semibold text-[#1c1917]">{item.name}</span>
                    <span className="block text-[10px] text-[#6f675f]">{formatGhs(item.priceGhs)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-[#f6f3ee]/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
          <button
            type="button"
            disabled={!product.inStock}
            onClick={onAdd}
            className="flex w-full items-center justify-between rounded-full bg-[#1c1917] px-4 py-3.5 text-sm font-bold text-white disabled:opacity-40"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {product.inStock ? (qty > 0 ? `Add another · ${qty} in bag` : "Add to bag") : "Sold out"}
            </span>
            <span>{formatGhs(product.priceGhs)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SpecPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-2 py-2 text-center ring-1 ring-black/5">
      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#9a8f84]">{label}</p>
      <p className="mt-1 text-xs font-semibold text-[#1c1917]">{value}</p>
    </div>
  );
}

function MediaFill({ product, playing }: { product: Product; playing: boolean }) {
  if (playing && product.videoUrl) {
    return (
      <video
        src={product.videoUrl}
        poster={productPoster(product)}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  return (
    <Image
      src={productPoster(product)}
      alt={product.name}
      fill
      className="object-cover"
      sizes="(max-width: 768px) 100vw, 720px"
    />
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-[#d9d0c5] bg-white/70 px-6 py-16 text-center">
      <p className="font-display text-lg font-semibold text-[#1c1917]">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-[#6f675f]">{body}</p>
    </div>
  );
}
