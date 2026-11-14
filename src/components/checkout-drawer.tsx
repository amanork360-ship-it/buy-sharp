"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { createOrder } from "@/lib/data/repository";
import { formatGhs } from "@/lib/format";
import {
  appBaseUrl,
  clientPaystackPublicKey,
  clientShouldSimulatePayments,
} from "@/lib/paystack-client";
import type { FulfillmentType, Product, Shop } from "@/lib/types";

type Props = {
  open: boolean;
  onClose: () => void;
  shop: Shop;
  products: Product[];
};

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

export function CheckoutDrawer({ open, onClose, shop, products }: Props) {
  const router = useRouter();
  const { lines, add, remove, clear, itemCount, totalFor } = useCart();
  const [fulfillment, setFulfillment] = useState<FulfillmentType>("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [landmark, setLandmark] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = totalFor(products);
  const simulate = clientShouldSimulatePayments();

  const cartItems = useMemo(
    () =>
      lines
        .map((l) => {
          const targetId = normalizeId(l.productId);
          const product = products.find((p) => normalizeId(p.id) === targetId);
          if (!product) return null;
          return { product, quantity: l.quantity };
        })
        .filter(Boolean) as { product: Product; quantity: number }[],
    [lines, products],
  );

  if (!open) return null;

  async function completeSimulatedPayment() {
    setError(null);
    if (!name.trim() || !phone.trim()) {
      setError("Enter your name and WhatsApp number.");
      return;
    }
    if (fulfillment === "delivery" && !landmark.trim()) {
      setError("Add a delivery landmark.");
      return;
    }
    setBusy(true);
    try {
      const order = await createOrder({
        shopId: shop.id,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        fulfillment,
        landmark: fulfillment === "delivery" ? landmark.trim() : "Pickup",
        items: cartItems.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
      });
      clear();
      onClose();
      router.push(`/receipt/${order.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create order. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function startPaystack() {
    setError(null);
    if (!name.trim() || !phone.trim()) {
      setError("Enter your name and WhatsApp number.");
      return;
    }
    if (fulfillment === "delivery" && !landmark.trim()) {
      setError("Add a delivery landmark.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: shop.id,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          fulfillment,
          landmark: fulfillment === "delivery" ? landmark.trim() : "Pickup",
          items: cartItems.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
          })),
          simulate: false,
        }),
      });
      const json = (await res.json()) as {
        authorizationUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.authorizationUrl) {
        throw new Error(json.error || "Paystack initialization failed");
      }
      clear();
      window.location.href = json.authorizationUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment init failed");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Close checkout"
        className="animate-fade-in absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <div className="animate-slide-up relative flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Your Cart
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-muted hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <ul className="space-y-3">
            {cartItems.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{product.name}</p>
                  <p className="text-xs text-muted">
                    {formatGhs(product.priceGhs)} each
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-primary/10 p-0.5">
                  <button
                    type="button"
                    onClick={() => remove(product.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-primary"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-5 text-center text-sm font-bold text-primary-dark">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => add(product.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-background p-1">
            {(["delivery", "pickup"] as FulfillmentType[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFulfillment(mode)}
                className={`rounded-lg py-2.5 text-sm font-semibold capitalize transition ${
                  fulfillment === mode
                    ? "bg-primary text-white shadow"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Customer Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kwame"
              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">
              WhatsApp Phone Number
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0244 123 456"
              inputMode="tel"
              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
            />
          </label>
          {fulfillment === "delivery" ? (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">
                Delivery Landmark
              </span>
              <textarea
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Main Gate, East Legon. Near the big tree"
                rows={2}
                className="w-full resize-none rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              />
            </label>
          ) : null}

          {error ? (
            <p className="text-sm font-medium text-danger">{error}</p>
          ) : null}
        </div>

        <div className="space-y-2 border-t border-border px-4 py-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">
              {itemCount} item{itemCount === 1 ? "" : "s"}
            </span>
            <span className="font-bold">{formatGhs(total)}</span>
          </div>
          {simulate ? (
            <button
              type="button"
              disabled={busy || itemCount === 0}
              onClick={completeSimulatedPayment}
              className="w-full rounded-2xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
            >
              {busy ? "Processing…" : `Pay ${formatGhs(total)}`}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || itemCount === 0 || !clientPaystackPublicKey()}
              onClick={startPaystack}
              className="w-full rounded-2xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
            >
              {busy ? "Redirecting…" : `Pay ${formatGhs(total)}`}
            </button>
          )}
          {simulate ? (
            <button
              type="button"
              disabled={busy || itemCount === 0}
              onClick={completeSimulatedPayment}
              className="w-full rounded-2xl border border-dashed border-primary/40 py-2.5 text-xs font-semibold text-primary-dark"
            >
              Simulate Payment Success
            </button>
          ) : null}
          <p className="text-center text-[11px] text-muted">
            GHS · MTN MoMo / Telecel Cash / Card via Paystack
          </p>
        </div>
      </div>
    </div>
  );
}
