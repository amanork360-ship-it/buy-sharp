"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bike,
  Check,
  ClipboardCopy,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Store,
} from "lucide-react";
import { SIMULATOR_SHOPS } from "@/lib/home-data";
import { formatGhs } from "@/lib/format";

type PayOption = "mtn_momo" | "telecel_cash" | "card";
type OutputTab = "receipt" | "rider";

const PAY_LABEL: Record<PayOption, string> = {
  mtn_momo: "MTN MoMo",
  telecel_cash: "Telecel Cash",
  card: "Card",
};

export function OrderSimulatorSection() {
  const [shopId, setShopId] = useState(SIMULATOR_SHOPS[0].id);
  const [cart, setCart] = useState<Record<string, number>>({
    jollof: 2,
    asaana: 1,
  });
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">(
    "delivery",
  );
  const [payment, setPayment] = useState<PayOption>("mtn_momo");
  const [outputTab, setOutputTab] = useState<OutputTab>("receipt");
  const [copied, setCopied] = useState(false);

  const shop = useMemo(
    () => SIMULATOR_SHOPS.find((s) => s.id === shopId) ?? SIMULATOR_SHOPS[0],
    [shopId],
  );

  function selectShop(nextId: string) {
    setShopId(nextId);
    const nextShop = SIMULATOR_SHOPS.find((s) => s.id === nextId);
    if (nextShop) {
      setCart({
        [nextShop.products[0].id]: 1,
        [nextShop.products[2].id]: 1,
      });
    }
    setCopied(false);
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[productId] ?? 0) + delta);
      return { ...prev, [productId]: nextQty };
    });
    setCopied(false);
  }

  const lines = useMemo(
    () =>
      shop.products
        .map((p) => ({ product: p, qty: cart[p.id] ?? 0 }))
        .filter((l) => l.qty > 0),
    [shop, cart],
  );

  const totalItems = lines.reduce((sum, l) => sum + l.qty, 0);
  const totalGhs = lines.reduce(
    (sum, l) => sum + l.qty * l.product.priceGhs,
    0,
  );

  const receiptText = useMemo(() => {
    const header = `*${shop.name} — Receipt*`;
    const body =
      lines.length > 0
        ? lines.map(
            (l) =>
              `• ${l.qty}x ${l.product.name} — ${formatGhs(l.qty * l.product.priceGhs)}`,
          )
        : ["• Tap + on an item to preview your order"];
    return [
      header,
      "Order #043",
      "Customer: Akosua Mensah",
      "",
      ...body,
      "",
      `*Total Paid: ${formatGhs(totalGhs)}*`,
      `Paid via ${PAY_LABEL[payment]}`,
      fulfillment === "delivery"
        ? `Deliver to: ${shop.defaultLandmark}`
        : "Pickup order",
      "",
      "View receipt: https://buysharp.app/receipt/043",
    ].join("\n");
  }, [shop, lines, totalGhs, payment, fulfillment]);

  const riderText = useMemo(() => {
    const loc =
      fulfillment === "delivery"
        ? `Deliver to: ${shop.defaultLandmark}`
        : "Pickup at counter";
    return `Order #043 | Akosua Mensah | 0244123456 | ${loc} | ${totalItems} item${totalItems === 1 ? "" : "s"} (${formatGhs(totalGhs)} PAID)`;
  }, [fulfillment, shop, totalItems, totalGhs]);

  const activeMessage = outputTab === "receipt" ? receiptText : riderText;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="simulator"
      className="scroll-mt-20 border-y border-border bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            <Smartphone className="h-3.5 w-3.5" />
            Interactive Order Studio
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Try the order-to-receipt flow right here.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Switch businesses, tap items in or out of the cart, and watch your
            WhatsApp receipt and rider dispatch note update instantly.
          </p>
        </div>

        {/* Business Preset Switcher */}
        <div className="scrollbar-none -mx-4 mt-8 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
          {SIMULATOR_SHOPS.map((preset) => {
            const active = preset.id === shopId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectShop(preset.id)}
                className={`inline-flex shrink-0 items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 text-sm font-semibold transition ${
                  active
                    ? "border-primary bg-primary text-white shadow-md shadow-primary/20"
                    : "border-border bg-background text-foreground hover:border-primary/40"
                }`}
              >
                <span className="relative h-7 w-7 overflow-hidden rounded-full ring-1 ring-white/40">
                  <Image
                    src={preset.image}
                    alt={preset.imageAlt}
                    fill
                    className="object-cover"
                    sizes="28px"
                  />
                </span>
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>

        {/* Split Interactive Studio */}
        <div className="mt-8 grid items-stretch gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-12">
          {/* Left: Mini Interactive Customer Storefront */}
          <div className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-border bg-background shadow-sm sm:rounded-[28px] lg:col-span-6">
            <div className="relative h-40 overflow-hidden sm:h-52">
              <Image
                src={shop.image}
                alt={shop.imageAlt}
                fill
                className="object-cover object-top"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white sm:inset-x-5 sm:bottom-4">
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-emerald-300 sm:text-[11px]">
                    {shop.category} · {shop.city}
                  </p>
                  <h3 className="truncate font-display text-xl font-extrabold sm:text-2xl">
                    {shop.name}
                  </h3>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-primary sm:px-3 sm:text-xs">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {totalItems} in cart
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Tap to adjust quantities
              </p>

              <div className="mt-3 space-y-2.5">
                {shop.products.map((product) => {
                  const qty = cart[product.id] ?? 0;
                  return (
                    <div
                      key={product.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                        qty > 0
                          ? "border-primary/40 bg-white shadow-sm"
                          : "border-border bg-white/60"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {product.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {product.note} ·{" "}
                          <span className="font-semibold text-primary">
                            {formatGhs(product.priceGhs)}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, -1)}
                          disabled={qty === 0}
                          aria-label={`Remove one ${product.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground transition hover:border-primary disabled:opacity-35 sm:h-8 sm:w-8"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-sm font-bold text-foreground">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, 1)}
                          aria-label={`Add one ${product.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-dark sm:h-8 sm:w-8"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Fulfillment & Payment controls */}
              <div className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                    Fulfillment
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 ring-1 ring-border">
                    <button
                      type="button"
                      onClick={() => setFulfillment("delivery")}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        fulfillment === "delivery"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      <Bike className="h-3.5 w-3.5" />
                      Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment("pickup")}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        fulfillment === "pickup"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" />
                      Pickup
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1 ring-1 ring-border">
                    {(
                      [
                        ["mtn_momo", "MTN"],
                        ["telecel_cash", "Telecel"],
                        ["card", "Card"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPayment(key)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                          payment === key
                            ? "bg-sidebar-bg text-white"
                            : "text-muted hover:text-foreground"
                        }`}
                      >
                        {key === "card" && <CreditCard className="h-3 w-3" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live WhatsApp Receipt & Rider Dispatch Console */}
          <div className="flex min-w-0 flex-col overflow-hidden rounded-[24px] bg-[#111111] p-4 text-white shadow-xl shadow-black/20 sm:rounded-[28px] sm:p-7 lg:col-span-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF7A2F]">
                  Live Vendor Output
                </p>
                <h3 className="mt-1 font-display text-lg font-bold sm:text-xl">
                  Instant receipt &amp; dispatch message
                </h3>
              </div>
              <div className="inline-flex max-w-full rounded-full bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setOutputTab("receipt");
                    setCopied(false);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition sm:px-3.5 ${
                    outputTab === "receipt"
                      ? "bg-white text-[#111111]"
                      : "text-neutral-300 hover:text-white"
                  }`}
                >
                  WhatsApp Receipt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOutputTab("rider");
                    setCopied(false);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition sm:px-3.5 ${
                    outputTab === "rider"
                      ? "bg-white text-[#111111]"
                      : "text-neutral-300 hover:text-white"
                  }`}
                >
                  Rider Note
                </button>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-3 sm:gap-3">
              <div className="min-w-0 rounded-2xl bg-white/10 p-3">
                <p className="text-[11px] text-neutral-400">Items</p>
                <p className="mt-0.5 font-display text-lg font-extrabold sm:text-xl">
                  {totalItems}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-white/10 p-3">
                <p className="text-[11px] text-neutral-400">Payment</p>
                <p className="mt-0.5 truncate font-display text-sm font-bold sm:text-base lg:text-lg">
                  {PAY_LABEL[payment]}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-[#FF5C00]/20 p-3 ring-1 ring-[#FF5C00]/40">
                <p className="text-[11px] text-orange-200">Total Paid</p>
                <p className="mt-0.5 truncate font-display text-base font-extrabold text-[#FF7A2F] sm:text-lg lg:text-xl">
                  {formatGhs(totalGhs)}
                </p>
              </div>
            </div>

            {/* Simulated WhatsApp Message Bubble */}
            <div className="mt-5 flex-1 rounded-2xl bg-[#1A1A1E] p-3.5 ring-1 ring-white/10 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <MessageCircle className="h-4 w-4 text-[#FF5C00]" />
                  {outputTab === "receipt"
                    ? "Ready to send to customer"
                    : "Ready to send to rider"}
                </span>
                <span className="rounded-full bg-[#FF5C00]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF7A2F]">
                  Auto-formatted
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl rounded-tl-sm bg-white p-3.5 text-left text-sm leading-relaxed text-foreground shadow-sm sm:p-4">
                <pre className="whitespace-pre-wrap break-words font-sans text-[12.5px] leading-relaxed sm:text-[13px]">
                  {activeMessage}
                </pre>
                <div className="mt-2 flex items-center justify-end gap-1 text-[11px] font-medium text-[#FF5C00]">
                  Just now · <Check className="h-3.5 w-3.5" />
                  <Check className="-ml-2.5 h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#111111] transition hover:bg-neutral-100"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#FF5C00]" />
                    Copied message
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4" />
                    Copy Message
                  </>
                )}
              </button>
              <Link
                href="/shop/amas-kitchen"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF5C00] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E04E00]"
              >
                Real Checkout Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
