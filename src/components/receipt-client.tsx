"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, Share2 } from "lucide-react";
import { getOrder, getShopBySlug } from "@/lib/data/repository";
import { seedShop } from "@/lib/data/seed";
import {
  formatGhs,
  formatOrderNumber,
  paymentMethodLabel,
} from "@/lib/format";
import { appBaseUrl } from "@/lib/paystack-client";
import { buildReceiptMessage, waMeUrl } from "@/lib/whatsapp";
import type { Order, Shop } from "@/lib/types";

export function ReceiptClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [shop, setShop] = useState<Shop>(seedShop);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const o = await getOrder(orderId);
      if (cancelled) return;
      if (!o) {
        setOrder(null);
        setLoading(false);
        return;
      }
      const s = (await getShopBySlug(seedShop.slug)) ?? seedShop;
      if (cancelled) return;
      setOrder(o);
      setShop(s);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted">
        Loading receipt…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-display text-xl font-semibold">Receipt not found</p>
        <p className="text-sm text-muted">
          This receipt lives in this browser&apos;s demo data.
        </p>
        <Link href="/shop/amas-kitchen" className="text-sm font-semibold text-primary">
          Order again
        </Link>
      </div>
    );
  }

  const receiptUrl = `${appBaseUrl()}/receipt/${order.id}`;

  function shareWhatsApp() {
    const text = buildReceiptMessage(order!, shop, receiptUrl);
    window.open(waMeUrl(order!.customerPhone, text), "_blank");
  }

  async function shareNative() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${shop.name} Receipt`,
          text: `Payment confirmed — Order ${formatOrderNumber(order!.orderNumber)}`,
          url: receiptUrl,
        });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(receiptUrl);
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-background px-4 py-8">
      <div className="animate-fade-in rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-primary">
            <CheckCircle2 className="h-10 w-10" strokeWidth={2} />
          </div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Payment Confirmed
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-foreground">
            Order {formatOrderNumber(order.orderNumber)}
          </h1>
          <p className="mt-1 text-sm text-muted">{shop.name}</p>
        </div>

        <div className="my-6 border-t border-dashed border-border" />

        <ul className="space-y-2">
          {order.items.map((item) => (
            <li
              key={`${item.productId}-${item.name}`}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <span className="text-foreground">
                {item.quantity}x {item.name}
              </span>
              <span className="shrink-0 font-medium">
                {formatGhs(item.unitPriceGhs * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="my-6 border-t border-dashed border-border" />

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Total Paid</span>
          <span className="text-xl font-bold text-foreground">
            {formatGhs(order.totalGhs)}
          </span>
        </div>

        <div className="mt-4 inline-flex rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-primary-dark">
          Paid via {paymentMethodLabel(order.paymentMethod)}
        </div>

        <p className="mt-4 text-sm text-muted">
          {order.customerName}
          {order.fulfillment === "delivery"
            ? ` · ${order.landmark}`
            : " · Pickup"}
        </p>
      </div>

      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={shareWhatsApp}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 text-sm font-bold text-white"
        >
          <MessageCircle className="h-5 w-5" />
          Share on WhatsApp
        </button>
        <button
          type="button"
          onClick={() => void shareNative()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3 text-sm font-semibold text-foreground"
        >
          <Share2 className="h-4 w-4" />
          Share receipt link
        </button>
        <Link
          href={`/shop/${shop.slug}`}
          className="block pt-2 text-center text-sm font-semibold text-primary"
        >
          Back to shop
        </Link>
      </div>
    </div>
  );
}
