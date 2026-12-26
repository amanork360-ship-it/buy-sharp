"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShopStorefront } from "@/components/shop-storefront";
import { getShopBySlug, listProducts } from "@/lib/data/repository";
import type { Product, Shop } from "@/lib/types";

export function ShopPageClient({
  slug,
  initialShop = null,
  initialProducts = [],
}: {
  slug: string;
  initialShop?: Shop | null;
  initialProducts?: Product[];
}) {
  const [shop, setShop] = useState<Shop | null>(initialShop);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(!initialShop);

  useEffect(() => {
    // If the server already loaded the shop, render immediately without blocking.
    if (initialShop) {
      setShop(initialShop);
      setProducts(initialProducts);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const s = await getShopBySlug(slug);
        if (cancelled) return;
        if (!s) {
          setShop(null);
          return;
        }
        const p = await listProducts(s.id);
        if (cancelled) return;
        setShop(s);
        setProducts(p);
      } catch (err) {
        console.warn("ShopPageClient load error:", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, initialShop, initialProducts]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted">
        Loading menu…
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="font-display text-xl font-semibold">Shop not found</p>
        <Link href="/" className="text-sm font-semibold text-primary">
          Back to Buy Sharp
        </Link>
      </div>
    );
  }

  return <ShopStorefront shop={shop} products={products} />;
}
