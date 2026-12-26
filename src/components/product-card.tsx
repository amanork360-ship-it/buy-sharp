"use client";

import { useState } from "react";
import Image from "next/image";
import { Heart, Minus, Plus, ArrowUpRight } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { formatGhsCompact } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { add, remove, qtyOf } = useCart();
  const [liked, setLiked] = useState(false);
  const qty = qtyOf(product.id);
  const maxStock = product.stockCount !== undefined ? product.stockCount : 99;
  const isAvailable = product.inStock && maxStock > 0;
  const atLimit = qty >= maxStock;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-white p-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Container */}
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-100">
        <Image
          src={
            product.imageUrl ||
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80"
          }
          alt={product.name}
          fill
          className={`object-cover transition-transform duration-300 group-hover:scale-105 ${
            isAvailable ? "" : "opacity-45 grayscale"
          }`}
          sizes="(max-width: 640px) 50vw, 260px"
        />

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => setLiked(!liked)}
          aria-label="Save item"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur transition hover:scale-105"
        >
          <Heart
            className={`h-3.5 w-3.5 ${liked ? "fill-rose-500 text-rose-500" : ""}`}
          />
        </button>

        {/* Stock Count Badge */}
        {isAvailable && product.stockCount !== undefined && product.stockCount <= 5 && (
          <span className="absolute left-2 top-2 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
            {product.stockCount} left
          </span>
        )}

        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800 shadow">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Info + Price + Action */}
      <div className="flex flex-1 flex-col gap-1 px-1 pt-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
          {product.category}
        </p>
        <h3 className="line-clamp-1 text-sm font-bold text-foreground">
          {product.name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <p className="text-sm font-extrabold text-foreground">
            {formatGhsCompact(product.priceGhs)}
          </p>

          {isAvailable ? (
            qty === 0 ? (
              <button
                type="button"
                aria-label={`Add ${product.name}`}
                onClick={() => add(product.id)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-dark active:scale-95"
                title="Add to Cart"
              >
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-full bg-primary/10 p-0.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => remove(product.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-primary shadow-sm"
                >
                  <Minus className="h-3 w-3" strokeWidth={2.5} />
                </button>
                <span className="min-w-4 text-center text-xs font-bold text-primary">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={atLimit}
                  onClick={() => add(product.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white shadow-sm disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" strokeWidth={2.5} />
                </button>
              </div>
            )
          ) : (
            <span className="text-[11px] font-semibold text-muted">Sold Out</span>
          )}
        </div>
      </div>
    </article>
  );
}
