"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, CheckCircle2, Download, MessageCircle, Share2 } from "lucide-react";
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
          This receipt is not available.
        </p>
        <Link href="/shop/amas-kitchen" className="text-sm font-semibold text-primary">
          Return to shop
        </Link>
      </div>
    );
  }

  const receiptUrl = `${appBaseUrl()}/receipt/${order.id}`;

  function shareWhatsApp() {
    const text = buildReceiptMessage(order!, shop, receiptUrl);
    window.open(waMeUrl(order!.customerPhone, text), "_blank");
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center bg-background px-4 py-8">
      {/* ── Receipt Card Styled exact from Mockup ── */}
      <div className="animate-fade-in rounded-3xl border border-border bg-card p-6 shadow-xl ring-1 ring-black/5">
        <div className="flex flex-col items-center text-center">
          {/* Big Green Circle Checkmark */}
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/20">
            <Check className="h-9 w-9 stroke-[3]" />
          </div>

          <h1 className="font-display text-xl font-black tracking-tight text-foreground">
            Payment Successful!
          </h1>
          <p className="mt-0.5 text-xs font-medium text-muted">
            Your order has been confirmed
          </p>

          {/* Shop Name & Order Number */}
          <div className="mt-5 border-t border-dashed border-border/80 pt-4 w-full">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">
              {shop.name}
            </p>
            <p className="mt-0.5 font-mono text-3xl font-black text-foreground">
              #{formatOrderNumber(order.orderNumber)}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
              ORDER RECEIPT
            </p>
          </div>
        </div>

        {/* Customer Info Key-Value Table */}
        <div className="mt-5 space-y-2 text-xs">
          <div className="flex justify-between border-b border-border/50 pb-1.5">
            <span className="text-muted">Customer:</span>
            <span className="font-bold text-foreground">{order.customerName}</span>
          </div>
          <div className="flex justify-between border-b border-border/50 pb-1.5">
            <span className="text-muted">Phone:</span>
            <span className="font-mono font-bold text-foreground">{order.customerPhone}</span>
          </div>
        </div>

        {/* Items List */}
        <div className="mt-4 space-y-2 border-b border-dashed border-border/80 pb-3 text-xs">
          {order.items.map((item, idx) => (
            <div key={`${item.productId}-${idx}`} className="flex justify-between">
              <span className="font-medium text-foreground">
                {item.quantity} × {item.name}
              </span>
              <span className="font-bold text-foreground">
                {formatGhs(item.unitPriceGhs * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        {/* Total Highlight */}
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-sm font-bold text-foreground">Total Paid:</span>
          <span className="font-display text-xl font-black text-primary">
            {formatGhs(order.totalGhs)}
          </span>
        </div>

        {/* Payment & Delivery Badges */}
        <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-muted">Payment:</span>
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <span>{paymentMethodLabel(order.paymentMethod)}</span>
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                Verified
              </span>
            </div>
          </div>
          <div className="flex items-start justify-between gap-2 pt-1 text-[11px]">
            <span className="text-muted">Fulfillment:</span>
            <span className="text-right font-medium text-foreground">
              {order.fulfillment === "delivery" ? `Delivery: ${order.landmark}` : "Pickup"}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2">
          {/* WhatsApp Action Button */}
          <button
            type="button"
            onClick={shareWhatsApp}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#128C7E] py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#075E54]"
          >
            <MessageCircle className="h-4 w-4" />
            Share on WhatsApp
          </button>

          {/* Secondary Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-white py-2 text-xs font-bold text-foreground transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <Link
              href={`/shop/${shop.slug}`}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-white py-2 text-xs font-bold text-foreground transition hover:bg-slate-50"
            >
              View Shop
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
