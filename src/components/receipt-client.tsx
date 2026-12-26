"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Download, MessageCircle, Smartphone } from "lucide-react";
import { getOrder, getShopById } from "@/lib/data/repository";
import { seedShop } from "@/lib/data/seed";
import {
  formatGhs,
  formatOrderNumber,
  formatPhoneDisplay,
  paymentMethodLabel,
  momoDialHref,
  shopMomoNetwork,
  shopMomoNumber,
} from "@/lib/format";
import { appBaseUrl } from "@/lib/paystack-client";
import { buildMomoSentMessage, buildReceiptMessage, waMeUrl } from "@/lib/whatsapp";
import type { Order, Shop } from "@/lib/types";

export function ReceiptClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [shop, setShop] = useState<Shop>(seedShop);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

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
      const s = (await getShopById(o.shopId)) ?? seedShop;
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
  const awaiting = order.paymentStatus !== "paid";
  const payTo = shopMomoNumber(shop);
  const network = shopMomoNetwork(shop);

  function shareWhatsApp() {
    const text = awaiting
      ? buildMomoSentMessage(order!, shop)
      : buildReceiptMessage(order!, shop, receiptUrl);
    const target = awaiting ? shop.whatsappPhone : order!.customerPhone;
    window.open(waMeUrl(target, text), "_blank");
  }

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(payTo.replace(/\s/g, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center bg-background px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:max-w-md sm:py-8">
      {/* ── Receipt Card Styled exact from Mockup ── */}
      <div className="animate-fade-in rounded-3xl border border-border bg-card p-5 shadow-xl ring-1 ring-black/5 sm:p-6 print:border-0 print:shadow-none print:ring-0">
        <div className="flex flex-col items-center text-center">
          {/* Big Green Circle Checkmark */}
          <div className={`mb-3 flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ${awaiting ? "bg-[#FF5C00] shadow-[#FF5C00]/25" : "bg-[#128C7E] shadow-[#128C7E]/25"}`}>
            {awaiting ? <Smartphone className="h-8 w-8" /> : <Check className="h-9 w-9 stroke-[3]" />}
          </div>

          <h1 className="font-display text-xl font-black tracking-tight text-foreground">
            {awaiting ? "Send Mobile Money" : "Payment Successful!"}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-muted">
            {awaiting
              ? "The shop starts your order once the money arrives"
              : "Your order has been confirmed"}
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
          <span className="text-sm font-bold text-foreground">
            {awaiting ? "Amount to send:" : "Total Paid:"}
          </span>
          <span className="font-display text-xl font-black text-primary">
            {formatGhs(order.totalGhs)}
          </span>
        </div>

        {/* Payment & Delivery Badges */}
        {awaiting ? (
          <div className="mt-4 rounded-2xl bg-[#FFF1E8] p-3 text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF5C00]">
              Send {network} to
            </p>
            <p className="mt-1 font-mono text-2xl font-black tracking-tight text-foreground">
              {formatPhoneDisplay(payTo)}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Reference {formatOrderNumber(order.orderNumber)} · {shop.name}
            </p>
            <button
              type="button"
              onClick={copyNumber}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-bold text-foreground"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Number copied" : "Copy number"}
            </button>
          </div>
        ) : null}

        <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-muted">Payment:</span>
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <span>{paymentMethodLabel(order.paymentMethod)}</span>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold ${awaiting ? "bg-amber-100 text-amber-800" : "bg-[#FFF1E8] text-[#FF5C00]"}`}>
                {awaiting ? "Awaiting" : "Verified"}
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
          {awaiting ? (
            <a
              href={momoDialHref(shop, order.totalGhs)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-bold text-white shadow-md"
            >
              <Smartphone className="h-4 w-4" />
              Open Mobile Money and send
            </a>
          ) : null}
          <button
            type="button"
            onClick={shareWhatsApp}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#075E54] ${awaiting ? "bg-[#128C7E]/90" : "bg-[#128C7E]"}`}
          >
            <MessageCircle className="h-4 w-4" />
            {awaiting ? "I've sent it — message the shop" : "Share on WhatsApp"}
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
