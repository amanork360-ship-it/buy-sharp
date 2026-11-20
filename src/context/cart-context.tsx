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
  // Core state
  lines: CartLine[];
  cartItems: CartLine[]; // alias for lines

  // Mutators (both naming conventions)
  add: (productId: string) => void;
  addItem: (productId: string) => void;
  remove: (productId: string) => void;
  removeItem: (productId: string) => void;
  setQty: (productId: string, quantity: number) => void;
  clear: () => void;
  clearCart: () => void;

  // Queries
  qtyOf: (productId: string) => number;
  getQuantity: (productId: string) => number;

  // Computed totals
  itemCount: number;
  cartCount: number;
  totalFor: (products: Product[]) => number;
  cartTotal: (products: Product[]) => number;
};

const CartContext = createContext<CartContextValue | null>(null);

function storageKey(slug: string) {
  return `tosharp_cart_${slug}`;
}

function resolveProductPrice(product: Product): number {
  const raw =
    (product as unknown as Record<string, unknown>).price_ghs ??
    product.priceGhs ??
    (product as unknown as Record<string, unknown>).price ??
    0;
  const num = typeof raw === "number" ? raw : parseFloat(String(raw));
  return Number.isFinite(num) ? num : 0;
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
      if (raw) {
        setLines(JSON.parse(raw) as CartLine[]);
      }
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
      if (quantity <= 0) {
        return prev.filter((l) => l.productId !== productId);
      }
      const existing = prev.find((l) => l.productId === productId);
      if (!existing) return [...prev, { productId, quantity }];
      return prev.map((l) =>
        l.productId === productId ? { ...l, quantity } : l,
      );
    });
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const qtyOf = useCallback(
    (productId: string) => {
      const line = lines.find((l) => l.productId === productId);
      return line?.quantity ?? 0;
    },
    [lines],
  );

  const itemCount = useMemo(
    () => lines.reduce((sum, l) => sum + (l.quantity || 0), 0),
    [lines],
  );

  const totalFor = useCallback(
    (products: Product[]) =>
      lines.reduce((sum, l) => {
        const p = products.find((x) => x.id === l.productId);
        if (!p) return sum;
        return sum + resolveProductPrice(p) * (l.quantity || 0);
      }, 0),
    [lines],
  );

  const value = useMemo(
    () => ({
      lines,
      cartItems: lines,
      add,
      addItem: add,
      remove,
      removeItem: remove,
      setQty,
      clear,
      clearCart: clear,
      qtyOf,
      getQuantity: qtyOf,
      itemCount,
      cartCount: itemCount,
      totalFor,
      cartTotal: totalFor,
    }),
    [lines, add, remove, setQty, clear, qtyOf, itemCount, totalFor],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
