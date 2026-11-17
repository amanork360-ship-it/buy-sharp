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
    <article className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
      <div
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100"
        style={{ position: "relative", width: "100%", aspectRatio: "4/3", overflow: "hidden" }}
      >
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className={`object-cover ${product.inStock ? "" : "opacity-60 grayscale"}`}
          sizes="(max-width: 640px) 50vw, 240px"
        />
        {!product.inStock ? (
          <span className="absolute left-2 top-2 rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
            Out of Stock
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
          {product.name}
        </h3>
        <p className="line-clamp-2 text-xs text-muted">{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <p className="text-sm font-bold text-foreground">
            {formatGhsCompact(product.priceGhs)}
          </p>
          {product.inStock ? (
            qty === 0 ? (
              <button
                type="button"
                aria-label={`Add ${product.name}`}
                onClick={() => add(product.id)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-dark active:scale-95"
              >
                <Plus className="h-5 w-5" strokeWidth={2.5} />
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-full bg-primary/10 p-0.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => remove(product.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-primary shadow-sm"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-5 text-center text-sm font-bold text-primary-dark">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => add(product.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )
          ) : (
            <span className="text-xs font-medium text-muted">Unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}
