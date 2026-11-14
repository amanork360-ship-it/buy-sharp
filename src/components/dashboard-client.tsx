"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  User,
  X,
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
import { getInsforgeClient, isInsforgeConfigured } from "@/lib/insforge";
import type { Order, OrderStatus, Product, Shop } from "@/lib/types";

type Tab = "orders" | "menu";

export function DashboardClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("orders");
  const [shop, setShop] = useState<Shop>(seedShop);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Vendor Auth State
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email?: string;
  } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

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

    // Poll for new orders every 30 seconds so paid orders appear without manual refresh
    const interval = setInterval(() => {
      void refresh();
    }, 30_000);

    // Check user auth session
    if (isInsforgeConfigured()) {
      const insforge = getInsforgeClient();
      if (insforge) {
        insforge.auth
          .getCurrentUser()
          .then(({ data }) => {
            if (data?.user) {
              setCurrentUser({
                id: data.user.id,
                email: data.user.email,
              });
            }
          })
          .catch(() => {});
      }
    }

    return () => clearInterval(interval);
  }, [refresh]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError("Enter both email and password.");
      return;
    }
    const insforge = getInsforgeClient();
    if (!insforge) {
      setAuthError("Database backend not configured.");
      return;
    }

    setAuthBusy(true);
    try {
      if (authMode === "signin") {
        const { data, error } = await insforge.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        if (data?.user) {
          setCurrentUser({ id: data.user.id, email: data.user.email });
          setAuthOpen(false);
          toast("Welcome back, Vendor!");
        }
      } else {
        const { data, error } = await insforge.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        if (data?.user) {
          setCurrentUser({ id: data.user.id, email: data.user.email });
          // If shop is unowned, link to this newly registered vendor
          if (shop.id && !shop.ownerId) {
            await insforge.database
              .from("shops")
              .update({ owner_id: data.user.id })
              .eq("id", shop.id);
          }
          setAuthOpen(false);
          toast("Vendor account created!");
        }
      }
      await refresh();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    const insforge = getInsforgeClient();
    if (insforge) {
      await insforge.auth.signOut();
    }
    setCurrentUser(null);
    toast("Signed out");
    await refresh();
  }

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
      id: editingId ?? `b${Date.now().toString(16).padStart(31, "0")}`,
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
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                TɔSharp Vendor
              </p>
              {currentUser ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-primary-dark">
                  <User className="h-2.5 w-2.5" />
                  Verified
                </span>
              ) : null}
            </div>
            <h1 className="font-display text-xl font-semibold text-foreground">
              {shop.name}
            </h1>
            <p className="text-xs text-muted">
              {currentUser
                ? `Logged in: ${currentUser.email}`
                : "Open demo · Sign in for ownership & RLS"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {currentUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setAuthOpen(true);
                }}
                className="flex items-center gap-1 rounded-xl bg-primary/10 px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
              >
                <Lock className="h-3 w-3" />
                Sign In
              </button>
            )}
            <Link
              href={`/shop/${shop.slug}`}
              className="rounded-xl bg-background px-3 py-2 text-xs font-semibold text-primary ring-1 ring-border"
            >
              View shop
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={copyShopLink}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-white shadow-sm"
        >
          <Link2 className="h-4 w-4" />
          Copy Shop Link
        </button>

        <div className="mt-3 flex items-center gap-1">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-background p-1">
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                tab === "orders"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted"
              }`}
            >
              Live Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("menu")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                tab === "menu"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted"
              }`}
            >
              Menu & Stock ({products.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            title="Refresh orders"
            className="flex items-center justify-center rounded-xl bg-background p-2 ring-1 ring-border hover:bg-card"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-3 px-4 py-4">
        {tab === "orders" ? (
          orders.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-semibold text-foreground">
                No paid orders yet
              </p>
              <p className="mt-1 text-sm text-muted">
                Orders placed in the customer storefront will appear here live.
              </p>
              <Link
                href={`/shop/${shop.slug}`}
                className="mt-3 inline-block rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white"
              >
                Place a test order
              </Link>
            </div>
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
                    ? `Deliver to: ${order.landmark}`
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
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-bold text-white shadow-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyRider(order)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white py-2.5 text-sm font-semibold text-foreground shadow-sm"
                  >
                    <ClipboardCopy className="h-4 w-4" />
                    Copy Rider Info
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void setStatus(order, "preparing")}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        order.status === "preparing"
                          ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                          : "bg-background text-muted ring-1 ring-border"
                      }`}
                    >
                      Preparing
                    </button>
                    <button
                      type="button"
                      onClick={() => void setStatus(order, "completed")}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        order.status === "completed"
                          ? "bg-primary/15 text-primary-dark ring-1 ring-primary/30"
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
          <div className="space-y-4 pt-2">
            <form
              onSubmit={saveProduct}
              className="scroll-mt-24 space-y-3 rounded-2xl bg-card p-4 pt-5 shadow-sm ring-1 ring-border"
            >
              <h2 className="font-display text-base font-semibold">
                {editingId ? "Edit menu item" : "Add menu item"}
              </h2>
              <input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Name (e.g. Jollof & Grilled Chicken)"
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
                placeholder="Price in GHS (e.g. 55)"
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
                  className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white shadow-sm"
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
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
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
          </div>
        )}
      </main>

      {/* Vendor Auth Modal */}
      {authOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setAuthOpen(false)}
          />
          <div className="relative w-full max-w-sm rounded-3xl bg-card p-6 shadow-2xl ring-1 ring-border">
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-display text-lg font-semibold text-foreground">
                {authMode === "signin" ? "Vendor Sign In" : "Register Shop Account"}
              </h3>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                className="rounded-full p-1.5 text-muted hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAuth} className="mt-3 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Email</span>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="vendor@kitchen.com"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Password</span>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary focus:ring-2"
                />
              </label>

              {authError ? (
                <p className="text-xs font-medium text-danger">{authError}</p>
              ) : null}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
              >
                {authBusy
                  ? "Authenticating…"
                  : authMode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === "signin" ? "signup" : "signin");
                  setAuthError(null);
                }}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {authMode === "signin"
                  ? "Don't have an account? Create one"
                  : "Already registered? Sign in"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
