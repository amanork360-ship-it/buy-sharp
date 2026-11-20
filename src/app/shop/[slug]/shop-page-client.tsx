"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShopStorefront } from "@/components/shop-storefront";
import { getShopBySlug, listProducts } from "@/lib/data/repository";
import type { Product, Shop } from "@/lib/types";

export function ShopPageClient({ slug }: { slug: string }) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
  }, [slug]);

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
          Back to TɔSharp
        </Link>
      </div>
    );
  }

  return <ShopStorefront shop={shop} products={products} />;
}
