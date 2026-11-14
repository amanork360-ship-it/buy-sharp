"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Link2,
  MessageCircle,
  Phone,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { DEMO_SHOP_SLUG, seedShop } from "@/lib/data/seed";
import {
  getShopBySlug,
  listOrders,
  listProducts,
  toggleStock,
  updateOrderStatus,
  upsertProduct,
} from "@/lib/data/repository";
import {
  formatGhs,
  formatOrderNumber,
  paymentMethodLabel,
} from "@/lib/format";
import { appBaseUrl } from "@/lib/paystack-client";
import { buildReceiptMessage, buildRiderInfo, waMeUrl } from "@/lib/whatsapp";
import type { Order, OrderStatus, Product, Shop } from "@/lib/types";

type Tab = "orders" | "menu";

export function DashboardClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("orders");
  const [shop, setShop] = useState<Shop>(seedShop);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Rice Dishes");
  const [formPrice, setFormPrice] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const s = (await getShopBySlug(DEMO_SHOP_SLUG)) ?? seedShop;
    const [o, p] = await Promise.all([listOrders(s.id), listProducts(s.id)]);
    setShop(s);
    setOrders(o);
    setProducts(p);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function copyShopLink() {
    const url = `${appBaseUrl()}/shop/${shop.slug}`;
    await navigator.clipboard.writeText(url);
    toast("Shop link copied!");
  }

  async function copyRider(order: Order) {
    await navigator.clipboard.writeText(buildRiderInfo(order));
    toast("Copied!");
  }

  function sendReceipt(order: Order) {
    const receiptUrl = `${appBaseUrl()}/receipt/${order.id}`;
    const text = buildReceiptMessage(order, shop, receiptUrl);
    window.open(waMeUrl(order.customerPhone, text), "_blank");
  }

  async function setStatus(order: Order, status: OrderStatus) {
    await updateOrderStatus(order.id, status);
    await refresh();
  }

  async function onToggleStock(product: Product) {
    await toggleStock(product.id, !product.inStock);
    await refresh();
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormPrice(String(product.priceGhs));
    setFormImage(product.imageUrl);
    setFormDesc(product.description);
    setTab("menu");
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(formPrice);
    if (!formName.trim() || Number.isNaN(price) || price < 0) {
      toast("Enter a valid name and price");
      return;
    }
    const product: Product = {
      id: editingId ?? `prod_${Date.now()}`,
      shopId: shop.id,
      name: formName.trim(),
      category: formCategory,
      description: formDesc.trim() || "Menu item",
      priceGhs: price,
      imageUrl:
        formImage.trim() ||
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80",
      inStock: true,
    };
    await upsertProduct(product);
    setEditingId(null);
    setFormName("");
    setFormPrice("");
    setFormImage("");
    setFormDesc("");
    toast(editingId ? "Item updated" : "Item added");
    await refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted">
        Loading dashboard…
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              TɔSharp Vendor
            </p>
            <h1 className="font-display text-xl font-semibold text-foreground">
              {shop.name}
            </h1>
            <p className="text-xs text-muted">Open demo · no login required</p>
          </div>
          <Link
            href={`/shop/${shop.slug}`}
            className="rounded-xl bg-background px-3 py-2 text-xs font-semibold text-primary ring-1 ring-border"
          >
            View shop
          </Link>
        </div>
        <button
          type="button"
          onClick={copyShopLink}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-white"
        >
          <Link2 className="h-4 w-4" />
          Copy Shop Link
        </button>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-background p-1">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`rounded-lg py-2 text-sm font-semibold ${
              tab === "orders"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted"
            }`}
          >
            Live Orders
          </button>
          <button
            type="button"
            onClick={() => setTab("menu")}
            className={`rounded-lg py-2 text-sm font-semibold ${
              tab === "menu"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted"
            }`}
          >
            Menu & Stock
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-3 px-4 py-4">
        {tab === "orders" ? (
          orders.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              No paid orders yet.
            </p>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="space-y-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold">
                      {formatOrderNumber(order.orderNumber)}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {order.customerName}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-dark ring-1 ring-emerald-200">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    Verified Paid
                  </span>
                </div>

                <ul className="space-y-1 text-sm text-foreground">
                  {order.items.map((item) => (
                    <li key={`${order.id}-${item.productId}`}>
                      {item.quantity}x {item.name}
                    </li>
                  ))}
                </ul>

                <p className="text-sm text-muted">
                  {order.fulfillment === "delivery"
                    ? order.landmark
                    : "Pickup order"}
                </p>
                <a
                  href={`tel:${order.customerPhone.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
                >
                  <Phone className="h-4 w-4" />
                  {order.customerPhone}
                </a>
                <p className="text-xs text-muted">
                  {formatGhs(order.totalGhs)} ·{" "}
                  {paymentMethodLabel(order.paymentMethod)}
                </p>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => sendReceipt(order)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-bold text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyRider(order)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white py-2.5 text-sm font-semibold text-foreground"
                  >
                    <ClipboardCopy className="h-4 w-4" />
                    Copy Rider Info
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void setStatus(order, "preparing")}
                      className={`rounded-xl py-2 text-xs font-bold ${
                        order.status === "preparing"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-background text-muted ring-1 ring-border"
                      }`}
                    >
                      Preparing
                    </button>
                    <button
                      type="button"
                      onClick={() => void setStatus(order, "completed")}
                      className={`rounded-xl py-2 text-xs font-bold ${
                        order.status === "completed"
                          ? "bg-primary/15 text-primary-dark"
                          : "bg-background text-muted ring-1 ring-border"
                      }`}
                    >
                      Completed
                    </button>
                  </div>
                </div>
              </article>
            ))
          )
        ) : (
          <>
            <form
              onSubmit={saveProduct}
              className="space-y-3 rounded-2xl bg-card p-4 ring-1 ring-border"
            >
              <h2 className="font-display text-base font-semibold">
                {editingId ? "Edit menu item" : "Add menu item"}
              </h2>
              <input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Name"
                className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              />
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              >
                <option>Rice Dishes</option>
                <option>Drinks</option>
                <option>Extras</option>
              </select>
              <input
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                placeholder="Price in GHS"
                inputMode="decimal"
                className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              />
              <input
                value={formImage}
                onChange={(e) => setFormImage(e.target.value)}
                placeholder="Image URL"
                className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              />
              <textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Short description"
                rows={2}
                className="w-full resize-none rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white"
                >
                  {editingId ? "Save changes" : "Add item"}
                </button>
                {editingId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setFormName("");
                      setFormPrice("");
                      setFormImage("");
                      setFormDesc("");
                    }}
                    className="rounded-xl px-4 text-sm font-semibold text-muted ring-1 ring-border"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>

            <ul className="space-y-3">
              {products.map((product) => (
                <li
                  key={product.id}
                  className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-border"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    <Image
                      src={product.imageUrl}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {product.name}
                    </p>
                    <p className="text-xs text-muted">
                      {product.category} · {formatGhs(product.priceGhs)}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(product)}
                        className="text-xs font-semibold text-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onToggleStock(product)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          product.inStock
                            ? "bg-emerald-50 text-primary-dark"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {product.inStock ? "In Stock" : "Sold Out"}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
