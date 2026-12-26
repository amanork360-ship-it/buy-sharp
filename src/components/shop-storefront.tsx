"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { CartProvider, useCart } from "@/context/cart-context";
import { CheckoutDrawer } from "@/components/checkout-drawer";
import { ShopGallery } from "@/components/shop-gallery";
import { formatGhs } from "@/lib/format";
import { productPoster } from "@/lib/product-media";
import type { Product, Shop } from "@/lib/types";

function StorefrontInner({
  shop,
  products,
}: {
  shop: Shop;
  products: Product[];
}) {
  const { lines, add, remove, setQty, clear, itemCount, totalFor } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const cartItems = useMemo(() => {
    return lines
      .map((l) => {
        const product = products.find((p) => p.id === l.productId);
        return product ? { product, quantity: l.quantity } : null;
      })
      .filter((x): x is { product: Product; quantity: number } => Boolean(x));
  }, [lines, products]);

  const subtotal = totalFor(products);

  return (
    <div className="min-h-dvh bg-[#f3efe8] pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-[#1c1917] lg:pb-12">
      <header className="sticky top-0 z-30 bg-[#f3efe8]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-black/5">
            <Image src={shop.logoUrl} alt="" fill className="object-cover" sizes="40px" />
          </div>
          <div className="min-w-0 text-center">
            <h1 className="truncate text-[12px] font-bold uppercase tracking-[0.28em] text-[#1c1917]">
              {shop.name}
            </h1>
            <p className="truncate text-[10px] text-[#9a8f84]">
              {shop.isOpen !== false ? "Open" : "Closed"}
              {shop.tagline ? ` · ${shop.tagline}` : ""}
            </p>
          </div>
          <button
            type="button"
            data-cart-target="true"
            onClick={() => itemCount > 0 && setCheckoutOpen(true)}
            aria-label="Open bag"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c1917] shadow-sm ring-1 ring-black/5"
          >
            <span
              data-cart-ping="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#FF5C00] opacity-0"
            />
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1c1917] px-1 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ── Main Split-Screen Workspace ── */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-12">
        {/* Left: Product Grid (8 cols on desktop) */}
        <div className="lg:col-span-8">
          <ShopGallery shop={shop} products={products} />
        </div>

        {/* Right: Live Cart Panel (Desktop, 4 cols) */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 rounded-3xl border border-border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-foreground">Cart</h2>
                {itemCount > 0 && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    {itemCount}
                  </span>
                )}
              </div>
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="text-xs font-semibold text-muted hover:text-danger"
                >
                  Clear All
                </button>
              )}
            </div>

            {cartItems.length === 0 ? (
              <div className="py-14 text-center">
                <ShoppingCart className="mx-auto h-10 w-10 text-muted/30" />
                <p className="mt-3 text-sm font-semibold text-foreground">Your cart is empty</p>
                <p className="mt-1 text-xs text-muted">Tap any product on the left to add it.</p>
              </div>
            ) : (
              <>
                <ul className="max-h-[45vh] divide-y divide-border/60 overflow-y-auto py-2 pr-1">
                  {cartItems.map(({ product, quantity }) => {
                    const maxStock = product.stockCount !== undefined ? product.stockCount : 99;
                    return (
                      <li key={product.id} className="flex items-center gap-3 py-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          <Image
                            src={productPoster(product)}
                            alt={product.name}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-foreground">{product.name}</p>
                          <p className="mt-0.5 text-xs font-semibold text-primary">
                            {formatGhs(product.priceGhs * quantity)}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => remove(product.id)}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-slate-100"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-bold">{quantity}</span>
                            <button
                              type="button"
                              disabled={quantity >= maxStock}
                              onClick={() => add(product.id)}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQty(product.id, 0)}
                          aria-label={`Remove ${product.name}`}
                          className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 space-y-2 border-t border-border pt-4 text-xs">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span className="font-semibold text-foreground">{formatGhs(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-foreground">
                    <span>Total Payment</span>
                    <span className="text-primary">{formatGhs(subtotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="mt-4 w-full rounded-full bg-primary py-3 text-sm font-bold text-white shadow-md transition hover:bg-primary-dark active:scale-[0.99]"
                >
                  Proceed to Payment →
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* ── Mobile Sticky Bottom Cart Bar ── */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="mx-auto flex w-full max-w-lg items-center justify-between rounded-full bg-primary px-5 py-3.5 text-white shadow-lg transition hover:bg-primary-dark active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs">
                {itemCount}
              </span>
              Proceed to Payment
            </span>
            <span className="text-sm font-extrabold">{formatGhs(subtotal)}</span>
          </button>
        </div>
      )}

      {/* ── Checkout Drawer ── */}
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
