import type { Order, Product } from "@/lib/types";
import { seedOrders, seedProducts } from "@/lib/data/seed";

const PRODUCTS_KEY = "tosharp_products_v1";
const ORDERS_KEY = "tosharp_orders_v1";
const ORDER_SEQ_KEY = "tosharp_order_seq_v1";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

export function loadProducts(): Product[] {
  if (!canUseStorage()) return structuredClone(seedProducts);
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    if (!raw) {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(seedProducts));
      return structuredClone(seedProducts);
    }
    return JSON.parse(raw) as Product[];
  } catch {
    return structuredClone(seedProducts);
  }
}

export function saveProducts(products: Product[]): void {
  if (!canUseStorage()) return;
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

export function loadOrders(): Order[] {
  if (!canUseStorage()) return structuredClone(seedOrders);
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(seedOrders));
      return structuredClone(seedOrders);
    }
    return JSON.parse(raw) as Order[];
  } catch {
    return structuredClone(seedOrders);
  }
}

export function saveOrders(orders: Order[]): void {
  if (!canUseStorage()) return;
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function nextOrderNumber(): number {
  if (!canUseStorage()) {
    const max = Math.max(0, ...seedOrders.map((o) => o.orderNumber));
    return max + 1;
  }
  const current = Number(localStorage.getItem(ORDER_SEQ_KEY) || "42");
  const next = current + 1;
  localStorage.setItem(ORDER_SEQ_KEY, String(next));
  return next;
}

export function resetDemoData(): void {
  if (!canUseStorage()) return;
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(seedProducts));
  localStorage.setItem(ORDERS_KEY, JSON.stringify(seedOrders));
  localStorage.setItem(ORDER_SEQ_KEY, "42");
}
