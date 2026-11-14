"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartLine, Product } from "@/lib/types";

type CartContextValue = {
  lines: CartLine[];
  add: (productId: string) => void;
  remove: (productId: string) => void;
  setQty: (productId: string, quantity: number) => void;
  clear: () => void;
  qtyOf: (productId: string) => number;
  itemCount: number;
  totalFor: (products: Product[]) => number;
};

const CartContext = createContext<CartContextValue | null>(null);

function storageKey(slug: string) {
  return `tosharp_cart_${slug}`;
}

export function CartProvider({
  shopSlug,
  children,
}: {
  shopSlug: string;
  children: React.ReactNode;
}) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(shopSlug));
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, [shopSlug]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(storageKey(shopSlug), JSON.stringify(lines));
  }, [lines, ready, shopSlug]);

  const add = useCallback((productId: string) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (existing) {
        return prev.map((l) =>
          l.productId === productId ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  }, []);

  const remove = useCallback((productId: string) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter((l) => l.productId !== productId);
      }
      return prev.map((l) =>
        l.productId === productId ? { ...l, quantity: l.quantity - 1 } : l,
      );
    });
  }, []);

  const setQty = useCallback((productId: string, quantity: number) => {
    setLines((prev) => {
      if (quantity <= 0) return prev.filter((l) => l.productId !== productId);
      const existing = prev.find((l) => l.productId === productId);
      if (!existing) return [...prev, { productId, quantity }];
      return prev.map((l) =>
        l.productId === productId ? { ...l, quantity } : l,
      );
    });
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const qtyOf = useCallback(
    (productId: string) =>
      lines.find((l) => l.productId === productId)?.quantity ?? 0,
    [lines],
  );

  const itemCount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines],
  );

  const totalFor = useCallback(
    (products: Product[]) =>
      lines.reduce((sum, l) => {
        const p = products.find((x) => x.id === l.productId);
        return sum + (p ? p.priceGhs * l.quantity : 0);
      }, 0),
    [lines],
  );

  const value = useMemo(
    () => ({ lines, add, remove, setQty, clear, qtyOf, itemCount, totalFor }),
    [lines, add, remove, setQty, clear, qtyOf, itemCount, totalFor],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
