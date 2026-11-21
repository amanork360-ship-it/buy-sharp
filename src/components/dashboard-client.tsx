"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  Box,
  Check,
  ChevronRight,
  ClipboardCopy,
  DollarSign,
  ExternalLink,
  Flame,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Package,
  Phone,
  Plus,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  User,
  Users,
  X,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { DEMO_SHOP_SLUG, seedShop } from "@/lib/data/seed";
import {
  getDashboardStats,
  getShopBySlug,
  listCustomers,
  listOrders,
  listProducts,
  markOrderPaid,
  toggleStock,
  updateOrderStatus,
  updateShopSettings,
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

type Tab = "overview" | "orders" | "products" | "customers" | "reports" | "settings";

export function DashboardClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shop, setShop] = useState<Shop>(seedShop);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<
    Array<{ phone: string; name: string; orderCount: number; totalSpentGhs: number; lastOrderAt: string }>
  >([]);
  const [stats, setStats] = useState({
    salesTodayGhs: 0,
    ordersToday: 0,
    pendingOrders: 0,
    totalCustomers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Vendor Auth State
  const [currentUser, setCurrentUser] = useState<{ id: string; email?: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Product Form state
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Rice Dishes");
  const [formPrice, setFormPrice] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Settings State
  const [settingsName, setSettingsName] = useState(shop.name);
  const [settingsTagline, setSettingsTagline] = useState(shop.tagline ?? "");
  const [settingsPhone, setSettingsPhone] = useState(shop.whatsappPhone);
  const [settingsDelivery, setSettingsDelivery] = useState(String(shop.deliveryFeeGhs ?? 0));
  const [settingsOpen, setSettingsOpen] = useState(shop.isOpen ?? true);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const s = (await getShopBySlug(DEMO_SHOP_SLUG)) ?? seedShop;
      const [o, p, st, cust] = await Promise.all([
        listOrders(s.id),
        listProducts(s.id),
        getDashboardStats(s.id),
        listCustomers(s.id),
      ]);

      setShop(s);
      setOrders(o);
      setProducts(p);
      setStats(st);
      setCustomers(cust);

      setSettingsName(s.name);
      setSettingsTagline(s.tagline ?? "");
      setSettingsPhone(s.whatsappPhone);
      setSettingsDelivery(String(s.deliveryFeeGhs ?? 0));
      setSettingsOpen(s.isOpen ?? true);
    } catch (err) {
      console.warn("Dashboard refresh error:", err);
    } finally {
      setLoading(false);
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    pollRef.current = setInterval(() => {
      void refresh(true);
    }, 15_000);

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

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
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

  function handleAcceptOrder(order: Order) {
    void updateOrderStatus(order.id, "accepted");
    const msg = `Hello ${order.customerName}! ✅ Your order #${formatOrderNumber(order.orderNumber)} from ${shop.name} has been accepted.\n🍱 Your food is being prepared.\n💰 Total paid: ${formatGhs(order.totalGhs)}.\nThank you for ordering with us!`;
    window.open(waMeUrl(order.customerPhone, msg), "_blank");
    toast("Order accepted & WhatsApp opened");
    void refresh();
  }

  function handleReadyOrder(order: Order) {
    void updateOrderStatus(order.id, "ready");
    const msg = `Hello ${order.customerName}! 🍲 Order #${formatOrderNumber(order.orderNumber)} is READY for pickup/delivery!`;
    window.open(waMeUrl(order.customerPhone, msg), "_blank");
    toast("Order marked ready");
    void refresh();
  }

  function handleCompleteOrder(order: Order) {
    void updateOrderStatus(order.id, "completed");
    toast("Order marked completed");
    void refresh();
  }

  async function handleMarkPaid(order: Order) {
    const success = await markOrderPaid(order.id);
    if (success) {
      toast(`Order #${formatOrderNumber(order.orderNumber)} verified as paid!`);
    } else {
      toast("Could not update order status");
    }
    await refresh();
  }

  function sendReceipt(order: Order) {
    const receiptUrl = `${appBaseUrl()}/receipt/${order.id}`;
    const text = buildReceiptMessage(order, shop, receiptUrl);
    window.open(waMeUrl(order.customerPhone, text), "_blank");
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
    setProductFormOpen(true);
    setTab("products");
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
    setProductFormOpen(false);
    toast(editingId ? "Item updated" : "Item added");
    await refresh();
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await updateShopSettings(shop.id, {
      name: settingsName,
      tagline: settingsTagline,
      whatsappPhone: settingsPhone,
      deliveryFeeGhs: Number(settingsDelivery) || 0,
      isOpen: settingsOpen,
    });
    toast("Settings saved successfully!");
    await refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-primary" />
        Loading TɔSharp vendor hub…
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background font-sans text-foreground">
      {/* ── Desktop Left Sidebar (Collapsible) ── */}
      <aside
        className={`hidden h-screen shrink-0 flex-col justify-between overflow-y-auto border-r border-white/10 bg-sidebar-bg text-white transition-all duration-300 lg:flex scrollbar-none ${
          sidebarCollapsed ? "w-20 p-3" : "w-64 p-5"
        }`}
      >
        <div className="space-y-6">
          {/* Brand header with Toggle Button */}
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 font-bold text-white ring-1 ring-white/20">
                  <ShoppingBag className="h-5 w-5 text-emerald-400" />
                </div>
                <div className="overflow-hidden">
                  <p className="font-display text-lg font-bold tracking-tight text-white">TɔSharp</p>
                  <p className="text-[11px] font-medium text-emerald-300">Buy Sharp. Eat Happy.</p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
          {sidebarCollapsed && (
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <ShoppingBag className="h-5 w-5 text-emerald-400" />
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="space-y-1">
            <button
              onClick={() => setTab("overview")}
              title="Overview"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-3.5"
              } ${
                tab === "overview" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Overview</span>}
            </button>
            <button
              onClick={() => setTab("orders")}
              title="Orders"
              className={`flex w-full items-center rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "justify-between px-3.5"
              } ${
                tab === "orders" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className={`flex items-center gap-3 ${sidebarCollapsed ? "relative" : ""}`}>
                <Package className="h-5 w-5 shrink-0" />
                {!sidebarCollapsed && <span>Orders</span>}
                {sidebarCollapsed && stats.pendingOrders > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
                    {stats.pendingOrders}
                  </span>
                )}
              </div>
              {!sidebarCollapsed && stats.pendingOrders > 0 && (
                <span className="flex h-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
                  {stats.pendingOrders}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab("products")}
              title="Products"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-3.5"
              } ${
                tab === "products" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Box className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Products</span>}
            </button>
            <button
              onClick={() => setTab("customers")}
              title="Customers"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-3.5"
              } ${
                tab === "customers" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Users className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Customers</span>}
            </button>
            <button
              onClick={() => setTab("reports")}
              title="Reports"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-3.5"
              } ${
                tab === "reports" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <TrendingUp className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Reports</span>}
            </button>
            <button
              onClick={() => setTab("settings")}
              title="Settings"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-3.5"
              } ${
                tab === "settings" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <MoreHorizontal className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Settings</span>}
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-4">
          {!sidebarCollapsed ? (
            <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 p-3.5 ring-1 ring-white/10">
              <div className="flex items-center gap-2 text-amber-300">
                <Flame className="h-4 w-4" />
                <p className="text-xs font-bold uppercase tracking-wider">Upgrade to Pro</p>
              </div>
              <p className="mt-1 text-[11px] text-white/70">Custom domain, SMS alerts & multi-staff.</p>
            </div>
          ) : (
            <div className="flex justify-center" title="Upgrade to Pro">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-white/10">
                <Flame className="h-4 w-4" />
              </div>
            </div>
          )}

          <div className={`flex items-center border-t border-white/10 pt-3 ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
                {shop.name.charAt(0)}
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{shop.name}</p>
                  <p className="text-[10px] text-emerald-300">
                    {currentUser ? "Verified Vendor" : "Demo Vendor"}
                  </p>
                </div>
              )}
            </div>
            {!sidebarCollapsed && (
              currentUser ? (
                <button onClick={handleSignOut} title="Sign Out" className="text-white/60 hover:text-white">
                  <LogOut className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthOpen(true);
                  }}
                  className="text-xs font-bold text-emerald-300 hover:text-white"
                >
                  Sign In
                </button>
              )
            )}
          </div>
        </div>
      </aside>

      {/* ── Mobile Sidebar Drawer ── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Drawer panel */}
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col justify-between bg-[#143522] p-5 text-white shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 font-bold text-white ring-1 ring-white/20">
                    <ShoppingBag className="h-5 w-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold tracking-tight text-white">TɔSharp</p>
                    <p className="text-[11px] font-medium text-emerald-300">Buy Sharp. Eat Happy.</p>
                  </div>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-1 text-white/70 hover:bg-white/10">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {[
                  { id: "overview", label: "Overview", icon: LayoutDashboard },
                  { id: "orders", label: "Orders", icon: Package, badge: stats.pendingOrders },
                  { id: "products", label: "Products", icon: Box },
                  { id: "customers", label: "Customers", icon: Users },
                  { id: "reports", label: "Reports", icon: TrendingUp },
                  { id: "settings", label: "Settings", icon: MoreHorizontal },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setTab(item.id as Tab);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        tab === item.id ? "bg-[#1a4a2f] text-white" : "text-emerald-100/70 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && item.badge > 0 ? (
                        <span className="flex h-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">{shop.name}</p>
                  <p className="text-[10px] text-emerald-300">{currentUser ? "Verified" : "Demo"}</p>
                </div>
                {currentUser && (
                  <button onClick={handleSignOut} className="text-white/60 hover:text-white">
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content Area ── */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto pb-20 lg:pb-6">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            {/* Hamburger Button for Desktop & Mobile Toggle */}
            <button
              type="button"
              onClick={() => {
                // If desktop (window wide), toggle collapsed. If mobile, open drawer.
                if (window.innerWidth >= 1024) {
                  setSidebarCollapsed(!sidebarCollapsed);
                } else {
                  setMobileMenuOpen(true);
                }
              }}
              aria-label="Toggle Navigation Menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition hover:bg-slate-100 active:scale-95"
            >
              <Menu className="h-5 w-5 text-foreground" />
            </button>

            <div className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-primary/20">
              <Image src={shop.logoUrl} alt={shop.name} fill className="object-cover" sizes="40px" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-base font-bold text-foreground lg:text-lg">
                  {shop.name}
                </h1>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                  ✓
                </span>
              </div>
              <p className="hidden text-xs text-muted md:block">{shop.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                shop.isOpen
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${shop.isOpen ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
              {shop.isOpen ? "Online" : "Closed"}
            </span>

            <button
              onClick={() => void refresh()}
              disabled={refreshing}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            </button>

            <button
              onClick={copyShopLink}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground transition hover:bg-slate-50"
            >
              <Link2 className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Copy Link</span>
            </button>

            <Link
              href={`/shop/${shop.slug}`}
              target="_blank"
              className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-primary-dark"
            >
              <span>View Shop</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Dynamic Tab Body */}
        <main className="flex-1 px-4 py-6 lg:px-8">
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Stat Cards 4-grid */}
              <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
                {/* 1. Today's Sales */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between text-emerald-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Today&apos;s Sales
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
                      <DollarSign className="h-4 w-4 text-emerald-600" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-black text-foreground">
                    {formatGhs(stats.salesTodayGhs)}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-emerald-600">↑ 12% vs yesterday</p>
                </div>

                {/* 2. Total Orders */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between text-blue-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Total Orders
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50">
                      <ShoppingBag className="h-4 w-4 text-blue-600" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-black text-foreground">{stats.ordersToday}</p>
                  <p className="mt-1 text-xs font-semibold text-blue-600">↑ 8% vs yesterday</p>
                </div>

                {/* 3. Pending Orders */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between text-amber-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Pending Orders
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50">
                      <Package className="h-4 w-4 text-amber-600" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-black text-foreground">{stats.pendingOrders}</p>
                  <p className="mt-1 text-xs font-semibold text-amber-600">Needs attention</p>
                </div>

                {/* 4. Total Customers */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between text-purple-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Customers
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50">
                      <Users className="h-4 w-4 text-purple-600" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-black text-foreground">{stats.totalCustomers}</p>
                  <p className="mt-1 text-xs font-semibold text-purple-600">Unique Ghanaian buyers</p>
                </div>
              </div>

              {/* Two columns: Live Orders & Quick stock */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Live orders preview (2-cols) */}
                <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-foreground">Live Orders</h2>
                      <p className="text-xs text-muted">Latest customer purchases</p>
                    </div>
                    <button
                      onClick={() => setTab("orders")}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted">No live orders yet.</div>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 4).map((order) => (
                        <div
                          key={order.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-3.5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-foreground">
                                #{formatOrderNumber(order.orderNumber)}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === "paid"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {order.paymentStatus === "paid" ? "PAID" : "AWAITING PAYMENT"}
                              </span>
                              <span className="text-xs text-muted">
                                {order.fulfillment === "delivery" ? "Delivery" : "Pickup"}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-foreground">
                              {order.customerName} · {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                            </p>
                            <p className="text-xs text-muted">
                              {formatGhs(order.totalGhs)} · {order.customerPhone}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {order.paymentStatus !== "paid" ? (
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                                  Awaiting Payment
                                </span>
                                <button
                                  onClick={() => handleMarkPaid(order)}
                                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                                  title="Mark as paid after verifying in Paystack"
                                >
                                  ✓ Mark Paid
                                </button>
                              </div>
                            ) : order.status === "pending" || order.status === "preparing" ? (
                              <button
                                onClick={() => handleAcceptOrder(order)}
                                className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                              >
                                Accept Order
                              </button>
                            ) : order.status === "accepted" ? (
                              <button
                                onClick={() => handleReadyOrder(order)}
                                className="rounded-xl border border-primary bg-emerald-50 px-3 py-1.5 text-xs font-bold text-primary hover:bg-emerald-100"
                              >
                                Mark Ready
                              </button>
                            ) : (
                              <button
                                onClick={() => sendReceipt(order)}
                                className="rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-bold text-foreground hover:bg-slate-50"
                              >
                                Receipt
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stock status preview */}
                <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-foreground">Stock Overview</h2>
                      <p className="text-xs text-muted">Quick inventory toggles</p>
                    </div>
                    <button
                      onClick={() => setTab("products")}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Manage →
                    </button>
                  </div>

                  <div className="space-y-3">
                    {products.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 border-b border-border/50 pb-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-foreground">{p.name}</p>
                          <p className="text-[11px] text-muted">{formatGhs(p.priceGhs)}</p>
                        </div>
                        <button
                          onClick={() => void onToggleStock(p)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            p.inStock ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {p.inStock ? "In Stock" : "Sold Out"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold">Orders Management</h2>
                  <p className="text-xs text-muted">All customer orders and fulfillment actions</p>
                </div>
                <button
                  onClick={() => void refresh()}
                  className="flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold hover:bg-slate-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
                  Refresh
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card py-16 text-center">
                  <p className="font-display text-base font-semibold">No orders yet</p>
                  <p className="mt-1 text-xs text-muted">Customer orders from your storefront will appear here live.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <article
                      key={order.id}
                      className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-foreground">
                              #{formatOrderNumber(order.orderNumber)}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                order.paymentStatus === "paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {order.paymentStatus === "paid" ? "VERIFIED PAID" : "AWAITING PAYMENT"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              Status: {order.status}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-bold text-foreground">{order.customerName}</p>
                        </div>
                        <p className="text-sm font-black text-primary">{formatGhs(order.totalGhs)}</p>
                      </div>

                      {/* Items */}
                      <ul className="divide-y divide-border/50 rounded-xl bg-background p-3 text-xs">
                        {order.items.map((item, idx) => (
                          <li key={`${item.productId}-${idx}`} className="flex justify-between py-1">
                            <span>
                              {item.quantity}x {item.name}
                            </span>
                            <span className="font-semibold text-muted">
                              {formatGhs(item.unitPriceGhs * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Delivery/Phone info */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                        <span>
                          {order.fulfillment === "delivery" ? `📍 Delivery: ${order.landmark}` : "🛍️ Pickup"}
                        </span>
                        <a
                          href={`tel:${order.customerPhone.replace(/\s/g, "")}`}
                          className="flex items-center gap-1 font-semibold text-primary"
                        >
                          <Phone className="h-3 w-3" />
                          {order.customerPhone}
                        </a>
                      </div>

                      {/* Buttons Action bar */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {order.paymentStatus !== "paid" ? (
                          <div className="flex flex-1 items-center gap-2">
                            <span className="flex flex-1 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 py-2 text-xs font-bold text-amber-700">
                              ⏳ Awaiting Payment
                            </span>
                            <button
                              onClick={() => handleMarkPaid(order)}
                              className="flex items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                              title="Manually mark this order as paid (use only after confirming payment on Paystack)"
                            >
                              ✓ Mark Paid
                            </button>
                          </div>
                        ) : order.status === "pending" || order.status === "preparing" ? (
                          <>
                            <button
                              onClick={() => handleAcceptOrder(order)}
                              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept & WhatsApp
                            </button>
                            <button
                              onClick={() => handleCompleteOrder(order)}
                              className="flex items-center justify-center rounded-xl border border-border bg-white px-3 py-2 text-xs font-bold text-foreground hover:bg-slate-50"
                            >
                              Complete
                            </button>
                          </>
                        ) : order.status === "accepted" ? (
                          <>
                            <button
                              onClick={() => handleReadyOrder(order)}
                              className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-primary bg-emerald-50 py-2 text-xs font-bold text-primary hover:bg-emerald-100"
                            >
                              Mark Ready
                            </button>
                            <button
                              onClick={() => sendReceipt(order)}
                              className="flex items-center justify-center rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-white shadow-sm"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleCompleteOrder(order)}
                              className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-border bg-white py-2 text-xs font-bold text-foreground hover:bg-slate-50"
                            >
                              Complete
                            </button>
                            <button
                              onClick={() => sendReceipt(order)}
                              className="flex items-center justify-center rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-white shadow-sm"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Products Tab */}
          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold">Products & Stock</h2>
                  <p className="text-xs text-muted">Manage food items, prices and live availability</p>
                </div>
                <button
                  onClick={() => setProductFormOpen(!productFormOpen)}
                  className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Meal
                </button>
              </div>

              {/* Add/Edit Product Modal/Accordion */}
              {productFormOpen && (
                <form
                  onSubmit={saveProduct}
                  className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <h3 className="text-sm font-bold">{editingId ? "Edit Meal" : "Add New Meal"}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Meal Name (e.g. Jollof & Chicken)"
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    />
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option>Rice Dishes</option>
                      <option>Drinks</option>
                      <option>Extras</option>
                      <option>Special</option>
                    </select>
                    <input
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="Price in GHS (e.g. 55)"
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    />
                    <input
                      value={formImage}
                      onChange={(e) => setFormImage(e.target.value)}
                      placeholder="Image URL (Unsplash or direct)"
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <textarea
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder="Short description..."
                    rows={2}
                    className="w-full rounded-xl border border-border p-3 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                    >
                      {editingId ? "Save Changes" : "Create Item"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProductFormOpen(false);
                        setEditingId(null);
                      }}
                      className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Product Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <div key={p.id} className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="64px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-foreground">{p.name}</p>
                      <p className="text-[11px] text-muted">
                        {p.category} · {formatGhs(p.priceGhs)}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="text-[11px] font-bold text-primary hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleStock(p)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            p.inStock ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {p.inStock ? "In Stock" : "Sold Out"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Customers Tab */}
          {tab === "customers" && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold">Customer Directory</h2>
                <p className="text-xs text-muted">People who ordered and their repeat purchases</p>
              </div>

              {customers.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted">
                  No verified customer records yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {customers.map((c) => (
                    <div
                      key={c.phone}
                      className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                          {c.name.charAt(0) || "C"}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{c.name}</p>
                          <a href={`tel:${c.phone}`} className="text-xs text-primary font-semibold">
                            {c.phone}
                          </a>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-primary">
                          {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                        </span>
                        <p className="mt-1 text-xs font-black text-foreground">
                          {formatGhs(c.totalSpentGhs)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reports Tab */}
          {tab === "reports" && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Reports & Analytics</h2>
                <p className="text-xs text-muted">Store performance metrics and sales trends</p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-foreground">Sales Summary</h3>
                  <p className="mt-2 text-3xl font-black text-primary">
                    {formatGhs(stats.salesTodayGhs)}
                  </p>
                  <p className="text-xs text-muted">Recorded today on Paystack (GHS)</p>

                  <div className="mt-6 flex h-32 items-end gap-2 border-b border-border pb-2">
                    {[40, 60, 45, 90, 75, 110, 85].map((val, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                        <div
                          style={{ height: `${val}%` }}
                          className="w-full rounded-t-lg bg-emerald-500 hover:bg-emerald-600 transition"
                        />
                        <span className="text-[10px] text-muted">
                          {["M", "T", "W", "T", "F", "S", "S"][idx]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-foreground">Payment Channels</h3>
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">MTN Mobile Money</span>
                      <span className="font-bold text-primary">85%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: "85%" }} />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2">
                      <span className="font-semibold">Telecel Cash</span>
                      <span className="font-bold text-primary">10%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-amber-500" style={{ width: "10%" }} />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2">
                      <span className="font-semibold">Bank Cards</span>
                      <span className="font-bold text-primary">5%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: "5%" }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {tab === "settings" && (
            <div className="max-w-xl space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold">Shop Settings</h2>
                <p className="text-xs text-muted">Update your brand, WhatsApp orders phone, and delivery</p>
              </div>

              <form onSubmit={saveSettings} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div>
                  <label className="text-xs font-bold text-muted">Shop Name</label>
                  <input
                    value={settingsName}
                    onChange={(e) => setSettingsName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted">Tagline</label>
                  <input
                    value={settingsTagline}
                    onChange={(e) => setSettingsTagline(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted">WhatsApp Phone (for orders)</label>
                  <input
                    value={settingsPhone}
                    onChange={(e) => setSettingsPhone(e.target.value)}
                    placeholder="0244123456"
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted">Default Delivery Fee (GHS)</label>
                  <input
                    value={settingsDelivery}
                    onChange={(e) => setSettingsDelivery(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-bold text-foreground">Accepting Orders Now</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(!settingsOpen)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      settingsOpen ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {settingsOpen ? "Open" : "Closed"}
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                >
                  Save Settings
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* ── Mobile Bottom Navigation Bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-border bg-card px-2 shadow-lg lg:hidden">
        <button
          onClick={() => setTab("overview")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${
            tab === "overview" ? "text-primary" : "text-muted"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          Home
        </button>
        <button
          onClick={() => setTab("orders")}
          className={`relative flex flex-col items-center gap-1 text-[11px] font-bold ${
            tab === "orders" ? "text-primary" : "text-muted"
          }`}
        >
          <Package className="h-5 w-5" />
          Orders
          {stats.pendingOrders > 0 && (
            <span className="absolute -top-1 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] text-white">
              {stats.pendingOrders}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab("products")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${
            tab === "products" ? "text-primary" : "text-muted"
          }`}
        >
          <Box className="h-5 w-5" />
          Products
        </button>
        <button
          onClick={() => setTab("settings")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${
            tab === "settings" ? "text-primary" : "text-muted"
          }`}
        >
          <MoreHorizontal className="h-5 w-5" />
          Settings
        </button>
      </nav>

      {/* Vendor Auth Modal */}
      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-card p-6 shadow-2xl ring-1 ring-border">
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-display text-base font-bold text-foreground">
                {authMode === "signin" ? "Vendor Sign In" : "Register Shop Account"}
              </h3>
              <button onClick={() => setAuthOpen(false)} className="rounded-full p-1 text-muted hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAuth} className="mt-3 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-muted">Email</span>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="vendor@kitchen.com"
                  className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-muted">Password</span>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              {authError && <p className="text-xs font-medium text-danger">{authError}</p>}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark disabled:opacity-50"
              >
                {authBusy ? "Authenticating…" : authMode === "signin" ? "Sign In" : "Create Account"}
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
                {authMode === "signin" ? "Need an account? Sign up" : "Already registered? Sign in"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
