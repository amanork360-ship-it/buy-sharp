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

// Maps legacy demo string IDs to standard database UUIDs
const LEGACY_ID_MAP: Record<string, string> = {
  prod_jollof: "b0000000-0000-0000-0000-000000000001",
  prod_waakye: "b0000000-0000-0000-0000-000000000002",
  prod_fried_rice: "b0000000-0000-0000-0000-000000000003",
  prod_banku: "b0000000-0000-0000-0000-000000000004",
  prod_asaana: "b0000000-0000-0000-0000-000000000005",
  prod_sobolo: "b0000000-0000-0000-0000-000000000006",
  prod_malt: "b0000000-0000-0000-0000-000000000007",
  prod_kelewele: "b0000000-0000-0000-0000-000000000008",
  prod_chicken_wings: "b0000000-0000-0000-0000-000000000009",
  prod_shito: "b0000000-0000-0000-0000-000000000010",
};

function normalizeId(id: string): string {
  return LEGACY_ID_MAP[id] ?? id;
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
        const parsed = JSON.parse(raw) as CartLine[];
        // Auto-migrate any legacy items stored in localStorage to normalized UUIDs
        const migrated = parsed.map((l) => ({
          ...l,
          productId: normalizeId(l.productId),
        }));
        setLines(migrated);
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

  const add = useCallback((rawId: string) => {
    const productId = normalizeId(rawId);
    setLines((prev) => {
      const existing = prev.find(
        (l) => normalizeId(l.productId) === productId,
      );
      if (existing) {
        return prev.map((l) =>
          normalizeId(l.productId) === productId
            ? { ...l, quantity: l.quantity + 1 }
            : l,
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  }, []);

  const remove = useCallback((rawId: string) => {
    const productId = normalizeId(rawId);
    setLines((prev) => {
      const existing = prev.find(
        (l) => normalizeId(l.productId) === productId,
      );
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter(
          (l) => normalizeId(l.productId) !== productId,
        );
      }
      return prev.map((l) =>
        normalizeId(l.productId) === productId
          ? { ...l, quantity: l.quantity - 1 }
          : l,
      );
    });
  }, []);

  const setQty = useCallback((rawId: string, quantity: number) => {
    const productId = normalizeId(rawId);
    setLines((prev) => {
      if (quantity <= 0) {
        return prev.filter(
          (l) => normalizeId(l.productId) !== productId,
        );
      }
      const existing = prev.find(
        (l) => normalizeId(l.productId) === productId,
      );
      if (!existing) return [...prev, { productId, quantity }];
      return prev.map((l) =>
        normalizeId(l.productId) === productId ? { ...l, quantity } : l,
      );
    });
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const qtyOf = useCallback(
    (rawId: string) => {
      const targetId = normalizeId(rawId);
      const line = lines.find((l) => normalizeId(l.productId) === targetId);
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
        const targetId = normalizeId(l.productId);
        const p = products.find((x) => normalizeId(x.id) === targetId);
        if (!p) return sum;
        const unitPrice = resolveProductPrice(p);
        return sum + unitPrice * (l.quantity || 0);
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
