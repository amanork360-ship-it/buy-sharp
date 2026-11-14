"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Search, ShoppingBag } from "lucide-react";
import { CartProvider, useCart } from "@/context/cart-context";
import { CheckoutDrawer } from "@/components/checkout-drawer";
import { ProductCard } from "@/components/product-card";
import { PRODUCT_CATEGORIES } from "@/lib/data/seed";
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
    <div className="mx-auto flex min-h-full w-full max-w-lg flex-col bg-background pb-28">
      <header className="sticky top-0 z-30 space-y-3 border-b border-border bg-card/95 px-4 pb-3 pt-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Image
            src={shop.logoUrl}
            alt=""
            width={44}
            height={44}
            className="rounded-xl"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold leading-tight text-foreground">
              {shop.name}
            </p>
            {shop.tagline ? (
              <p className="truncate text-xs text-muted">{shop.tagline}</p>
            ) : null}
          </div>
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu…"
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none ring-primary focus:ring-2"
          />
        </label>
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4">
          {PRODUCT_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                category === c
                  ? "bg-primary text-white"
                  : "bg-background text-muted ring-1 ring-border"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <main className="grid grid-cols-2 gap-3 px-4 py-4">
        {filtered.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
        {filtered.length === 0 ? (
          <p className="col-span-2 py-12 text-center text-sm text-muted">
            No items match your search.
          </p>
        ) : null}
      </main>

      {itemCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-4">
          <div className="flex w-full max-w-lg items-center gap-3 rounded-2xl bg-primary-dark px-4 py-3 text-white shadow-xl shadow-primary/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-emerald-100">
                {itemCount} item{itemCount === 1 ? "" : "s"}
              </p>
              <p className="truncate text-base font-bold">{formatGhs(total)}</p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-primary-dark"
            >
              View Cart
            </button>
          </div>
        </div>
      ) : null}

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
