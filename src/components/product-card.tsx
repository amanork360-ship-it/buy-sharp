"use client";

import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatGhsCompact } from "@/lib/format";
import { useCart } from "@/context/cart-context";

export function ProductCard({ product }: { product: Product }) {
  const { qtyOf, add, remove } = useCart();
  const qty = qtyOf(product.id);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-border">
      {/* Square image */}
      <div className="relative aspect-square bg-slate-100">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className={`object-cover ${product.inStock ? "" : "opacity-50 grayscale"}`}
          sizes="(max-width: 640px) 50vw, 240px"
        />
        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
          {product.name}
        </h3>
        <p className="text-sm font-semibold text-primary">
          {formatGhsCompact(product.priceGhs)}
        </p>

        {/* CTA */}
        <div className="mt-auto pt-2">
          {product.inStock ? (
            qty === 0 ? (
              <button
                type="button"
                aria-label={`Add ${product.name}`}
                onClick={() => add(product.id)}
                className="w-full rounded-full bg-primary px-4 py-1.5 text-sm font-bold text-white transition hover:bg-primary-dark active:scale-95"
              >
                + Add
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-full bg-primary/10 px-1 py-0.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => remove(product.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-primary shadow-sm"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
                <span className="min-w-6 text-center text-sm font-bold text-primary">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => add(product.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
              </div>
            )
          ) : null}
        </div>
      </div>
    </article>
  );
}
