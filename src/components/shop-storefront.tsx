"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Search, ShoppingCart } from "lucide-react";
import { CartProvider, useCart } from "@/context/cart-context";
import { CheckoutDrawer } from "@/components/checkout-drawer";
import { ProductCard } from "@/components/product-card";
import { formatGhs } from "@/lib/format";
import type { Product, Shop } from "@/lib/types";

function StorefrontInner({
  shop,
  products,
}: {
  shop: Shop;
  products: Product[];
}) {
  const { itemCount, totalFor } = useCart();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Derive unique categories from products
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
        p.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, query, category]);

  const total = totalFor(products);

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-lg flex-col bg-background pb-32">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 px-4 pb-3 pt-4 shadow-sm backdrop-blur">
        {/* Logo + name + cart icon row */}
        <div className="flex items-center gap-3">
          {/* Circular logo */}
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/20">
            <Image
              src={shop.logoUrl}
              alt={shop.name}
              fill
              className="object-cover"
              sizes="44px"
            />
          </div>

          {/* Name + tagline */}
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold leading-tight text-foreground">
              {shop.name}
            </p>
            {shop.tagline ? (
              <p className="truncate text-xs text-muted">{shop.tagline}</p>
            ) : null}
          </div>

          {/* Cart icon with badge */}
          <button
            type="button"
            aria-label="View cart"
            onClick={() => setCheckoutOpen(true)}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground transition hover:bg-primary/10"
          >
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                {itemCount > 9 ? "9+" : itemCount}
              </span>
            )}
          </button>
        </div>

        {/* Search */}
        <div className="mt-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search meals..."
              className="w-full rounded-full border border-border bg-background py-2.5 pl-10 pr-4 text-sm outline-none ring-primary transition focus:ring-2"
            />
          </label>
        </div>

        {/* Category pills */}
        <div className="scrollbar-none -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${
                category === c
                  ? "bg-primary font-semibold text-white"
                  : "border border-border bg-white font-medium text-muted hover:border-primary/40"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="flex-1 px-4 py-4">
        <h2 className="mb-3 font-display text-base font-bold text-foreground">
          Popular Meals
        </h2>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-muted">
            No items match your search.
          </p>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="py-6 text-center text-xs text-muted">
        Powered by{" "}
        <span className="font-semibold text-primary">TɔSharp</span>
      </footer>

      {/* ── Sticky cart bar ── */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-primary px-4 py-3 shadow-lg">
          <div className="mx-auto flex max-w-lg items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">🛒</span>
              <span className="text-sm font-medium text-white/90">
                Your cart ·{" "}
                <span className="font-bold text-white">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-white">
                {formatGhs(total)}
              </span>
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-primary transition hover:bg-primary-light active:scale-95"
              >
                View cart →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Checkout drawer ── */}
      <CheckoutDrawer
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        shop={shop}
        products={products}
      />
    </div>
  );
}

export function ShopStorefront({
  shop,
  products,
}: {
  shop: Shop;
  products: Product[];
}) {
  return (
    <CartProvider shopSlug={shop.slug}>
      <StorefrontInner shop={shop} products={products} />
    </CartProvider>
  );
}
