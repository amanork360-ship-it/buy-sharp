"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Box,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Filter,
  Flame,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  LucideIcon,
  MessageCircle,
  MoreHorizontal,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  Store,
  TrendingUp,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { DEMO_SHOP_SLUG, seedShop } from "@/lib/data/seed";
import {
  getDashboardStats,
  getShopBySlug,
  listCustomers,
  listOrders,
  listProducts,
  toggleStock,
  updateOrderStatus,
  updateShopSettings,
  upsertProduct,
} from "@/lib/data/repository";
import { formatGhs, formatOrderNumber, paymentMethodLabel } from "@/lib/format";
import { appBaseUrl } from "@/lib/paystack-client";
import { buildReceiptMessage, waMeUrl } from "@/lib/whatsapp";
import { getInsforgeClient, isInsforgeConfigured } from "@/lib/insforge";
import type { Order, OrderStatus, Product, Shop } from "@/lib/types";

type Tab = "overview" | "orders" | "products" | "customers" | "reports" | "settings";
type TimeRange = "7D" | "30D" | "90D" | "Custom";

export function DashboardClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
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

  // Time range selector for sales graph
  const [timeRange, setTimeRange] = useState<TimeRange>("7D");

  // Orders Filter & Search
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Products Filter & Search
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("all");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Rice Dishes");
  const [formPrice, setFormPrice] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formDesc, setFormDesc] = useState("");

  // Customers Filter
  const [customerSearch, setCustomerSearch] = useState("");

  // Shop Settings Form
  const [settingsName, setSettingsName] = useState("");
  const [settingsTagline, setSettingsTagline] = useState("");
  const [settingsPhone, setSettingsPhone] = useState("");
  const [settingsDelivery, setSettingsDelivery] = useState("0");
  const [settingsIsOpen, setSettingsIsOpen] = useState(true);

  // Vendor Auth
  const [currentUser, setCurrentUser] = useState<{ id: string; email?: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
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
    setSettingsIsOpen(s.isOpen ?? true);

    setLoading(false);
    if (!silent) setRefreshing(false);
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
          .catch(() => { });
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
      setAuthError("Please fill in both email and password.");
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
          toast("Signed in successfully!");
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
    toast("Shop link copied to clipboard!");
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
    function handleMarkStatus(order: Order, status: OrderStatus) {
      void updateOrderStatus(order.id, status);
      toast(`Order #${formatOrderNumber(order.orderNumber)} marked as ${status}`);
      void refresh();
    }

    function handleCompleteOrder(order: Order) {
      void updateOrderStatus(order.id, "completed");
      toast("Order marked completed");
      void refresh();
    }

    function sendReceipt(order: Order) {
      const receiptUrl = `${appBaseUrl()}/receipt/${order.id}`;
      const text = buildReceiptMessage(order, shop, receiptUrl);
      window.open(waMeUrl(order.customerPhone, text), "_blank");
    }

    async function onToggleStock(product: Product) {
      await toggleStock(product.id, !product.inStock);
      toast(`${product.name} is now ${!product.inStock ? "In Stock" : "Sold Out"}`);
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
      function openAddProduct() {
        setEditingProduct(null);
        setFormName("");
        setFormCategory("Rice Dishes");
        setFormPrice("");
        setFormImage("");
        setFormDesc("");
        setProductModalOpen(true);
      }

      function openEditProduct(p: Product) {
        setEditingProduct(p);
        setFormName(p.name);
        setFormCategory(p.category);
        setFormPrice(String(p.priceGhs));
        setFormImage(p.imageUrl);
        setFormDesc(p.description);
        setProductModalOpen(true);
      }

      async function saveProduct(e: React.FormEvent) {
        e.preventDefault();
        const price = Number(formPrice);
        if (!formName.trim() || Number.isNaN(price) || price < 0) {
          toast("Enter a valid name and price");
          toast("Please provide a valid name and price.");
          return;
        }
        const product: Product = {
          id: editingId ?? `b${Date.now().toString(16).padStart(31, "0")}`,
          id: editingProduct?.id ?? `b${Date.now().toString(16).padStart(31, "0")}`,
          shopId: shop.id,
          name: formName.trim(),
          category: formCategory,
          description: formDesc.trim() || "Menu item",
          description: formDesc.trim() || "Delicious dish",
          priceGhs: price,
          imageUrl:
            formImage.trim() ||
            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80",
          inStock: true,
          inStock: editingProduct ? editingProduct.inStock : true,
        };
        await upsertProduct(product);
        setEditingId(null);
        setFormName("");
        setFormPrice("");
        setFormImage("");
        setFormDesc("");
        setProductFormOpen(false);
        toast(editingId ? "Item updated" : "Item added");
        setProductModalOpen(false);
        toast(editingProduct ? "Product updated" : "Product created");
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
          isOpen: settingsIsOpen,
        });
        toast("Settings saved successfully!");
        toast("Settings updated successfully!");
        await refresh();
      }

      // Filtered orders
      const filteredOrders = useMemo(() => {
        return orders.filter((o) => {
          const matchSearch =
            !orderSearch ||
            o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
            o.customerPhone.includes(orderSearch) ||
            String(o.orderNumber).includes(orderSearch);

          const matchStatus =
            orderStatusFilter === "all" ||
            (orderStatusFilter === "paid" && o.paymentStatus === "paid") ||
            (orderStatusFilter === "awaiting" && o.paymentStatus !== "paid") ||
            o.status === orderStatusFilter;

          return matchSearch && matchStatus;
        });
      }, [orders, orderSearch, orderStatusFilter]);

      // Filtered products
      const filteredProducts = useMemo(() => {
        return products.filter((p) => {
          const matchSearch =
            !productSearch ||
            p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
            p.description.toLowerCase().includes(productSearch.toLowerCase());
          const matchCat = productCatFilter === "all" || p.category === productCatFilter;
          return matchSearch && matchCat;
        });
      }, [products, productSearch, productCatFilter]);

      // Product categories list
      const categoriesList = useMemo(() => {
        return Array.from(new Set(products.map((p) => p.category))).filter(Boolean);
      }, [products]);

      // Export orders to CSV
      function exportOrdersToCSV() {
        if (orders.length === 0) {
          toast("No orders to export.");
          return;
        }
        const headers = ["Order#", "Customer", "Phone", "Fulfillment", "Total(GHS)", "PaymentStatus", "OrderStatus", "Date"];
        const rows = orders.map((o) => [
          o.orderNumber,
          `"${o.customerName}"`,
          `"${o.customerPhone}"`,
          o.fulfillment,
          o.totalGhs,
          o.paymentStatus,
          o.status,
          o.createdAt,
        ]);
        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `orders_${shop.slug}_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast("Orders exported to CSV!");
      }

      // 7-day sales calculation for SVG graph
      const chartPoints = useMemo(() => {
        const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        // Group paid orders by weekday
        const dayTotals: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
        orders.forEach((o) => {
          if (o.paymentStatus === "paid") {
            const d = new Date(o.createdAt).getDay(); // 0 is Sun
            const monIndexed = (d + 6) % 7; // 0 is Mon
            dayTotals[monIndexed] = (dayTotals[monIndexed] || 0) + o.totalGhs;
          }
        });

        const maxVal = Math.max(100, ...Object.values(dayTotals));
        return days.map((day, idx) => ({
          day,
          amount: dayTotals[idx] || 0,
          yPercent: 100 - ((dayTotals[idx] || 0) / maxVal) * 80 - 10, // normalized between 10% and 90%
        }));
      }, [orders]);

      if (loading) {
        return (
          <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
            <RefreshCw className="mr-2 h-4 w-4 animate-spin text-primary" />
            Loading TɔSharp vendor hub…
            <RefreshCw className="mr-2 h-5 w-5 animate-spin text-primary" />
            <span className="font-medium">Connecting to TɔSharp vendor hub…</span>
          </div>
        );
      }

      return (
        <div className="flex min-h-screen w-full bg-background font-sans text-foreground">
          {/* ── Left Sidebar (Desktop) ── */}
          <aside className="hidden w-64 shrink-0 flex-col justify-between bg-sidebar-bg p-5 text-white lg:flex">
            <div className="flex min-h-screen w-full bg-background font-sans text-foreground antialiased">
              {/* ── LEFT SIDEBAR (Desktop 240px wide) ── */}
              <aside className="hidden w-[240px] shrink-0 flex-col justify-between bg-sidebar-bg p-4 text-white lg:flex">
                <div className="space-y-6">
                  {/* Brand header */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 font-bold text-white ring-1 ring-white/20">
                      {/* Logo Branding */}
                      <div className="flex items-center gap-3 px-2 pt-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                          <ShoppingBag className="h-5 w-5 text-emerald-400" />
                        </div>
                        <div>
                          <p className="font-display text-lg font-bold tracking-tight text-white">TɔSharp</p>
                          <p className="font-display text-lg font-black tracking-tight text-white">TɔSharp</p>
                          <p className="text-[11px] font-medium text-emerald-300">Buy Sharp. Eat Happy.</p>
                        </div>
                      </div>

                      {/* Navigation Links */}
                      <nav className="space-y-1">
                        <button
                          onClick={() => setTab("overview")}
                          className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === "overview" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${tab === "overview"
                              ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                              : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
                            }`}
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Overview
                          <span>Dashboard</span>
                        </button>

                        <button
                          onClick={() => setTab("orders")}
                          className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === "orders" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${tab === "orders"
                              ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                              : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <Package className="h-4 w-4" />
                            Orders
                            <span>Orders</span>
                          </div>
                          {stats.pendingOrders > 0 && (
                <span className="flex h-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow">
                  {stats.pendingOrders}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab("products")}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === "products" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                tab === "products"
                  ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                  : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Box className="h-4 w-4" />
              Products
              <span>Products</span>
            </button>

            <button
              onClick={() => setTab("customers")}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === "customers" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                tab === "customers"
                  ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                  : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Users className="h-4 w-4" />
              Customers
              <span>Customers</span>
            </button>

            <button
              onClick={() => setTab("reports")}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === "reports" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                tab === "reports"
                  ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                  : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              Reports
              <span>Reports</span>
            </button>

            <button
              onClick={() => setTab("settings")}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === "settings" ? "bg-sidebar-active text-white shadow-inner" : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                tab === "settings"
                  ? "bg-sidebar-active text-white shadow-sm ring-1 ring-white/10"
                  : "text-emerald-100/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <MoreHorizontal className="h-4 w-4" />
              Settings
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </button>
          </nav>
                    </div>

                    {/* Sidebar Footer */}
                    {/* Sidebar Bottom Cards */}
                    <div className="space-y-4">
                      <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 p-3.5 ring-1 ring-white/10">
                        <div className="flex items-center gap-2 text-amber-300">
                          <Flame className="h-4 w-4" />
                          {/* Upgrade Card */}
                          <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 to-emerald-500/10 p-4 ring-1 ring-amber-400/20">
                            <div className="flex items-center gap-1.5 text-amber-400">
                              <span className="text-sm">👑</span>
                              <p className="text-xs font-bold uppercase tracking-wider">Upgrade to Pro</p>
                            </div>
                            <p className="mt-1 text-[11px] text-white/70">Custom domain, SMS alerts & multi-staff.</p>
                            <p className="mt-1 text-[11px] leading-tight text-white/70">
                              Unlock custom domain, SMS notifications & multi-staff cashier.
                            </p>
                            <button
                              onClick={() => toast("TɔSharp Pro subscriptions launching in Ghana soon!")}
                              className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-amber-400 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-300"
                            >
                              Upgrade Now →
                            </button>
                          </div>

                          {/* Vendor Profile & Logout */}
                          <div className="flex items-center justify-between border-t border-white/10 pt-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/30 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                                    {shop.name.charAt(0)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-white">{shop.name}</p>
                                    <p className="text-[10px] text-emerald-300">
                                      {currentUser ? "Verified Vendor" : "Demo Vendor"}
                                      <p className="text-[10px] text-emerald-300/80">
                                        {currentUser ? "Verified Vendor" : "Demo Mode"}
                                      </p>
                                  </div>
                                </div>
                                {currentUser ? (
                                  <button onClick={handleSignOut} title="Sign Out" className="text-white/60 hover:text-white">
                                    <button
                                      onClick={handleSignOut}
                                      title="Sign Out"
                                      className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
                                    >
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
            )}
                                  </div>
        </div>
                            </aside>

                            {/* ── Main Content Area ── */}
                            <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-6">
                              {/* ── MAIN CONTENT WORKSPACE ── */}
                              <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-8">
                                {/* Top Navbar */}
                                <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur lg:px-8">
                                  <div className="flex items-center gap-3">
                                    <div className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-primary/20">
                                      <Image src={shop.logoUrl} alt={shop.name} fill className="object-cover" sizes="40px" />
                                      <div className="flex items-center gap-3 min-w-0">
                                        {/* Search Bar matching mockup */}
                                        <div className="relative hidden w-72 md:block">
                                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                                          <input
                                            value={orderSearch}
                                            onChange={(e) => {
                                              setOrderSearch(e.target.value);
                                              if (tab !== "orders") setTab("orders");
                                            }}
                                            placeholder="Search orders, products..."
                                            className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                          />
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
                                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${shop.isOpen
                                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                              : "bg-slate-100 text-slate-600"
          {/* Right Header Badges & Actions */}
          <div className="flex items-center gap-2.5">
                                          {/* Bell Notifications */}
                                          <div className="relative">
                                            <button
                                              onClick={() => toast(`${stats.pendingOrders} pending orders require preparation.`)}
                                              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted hover:bg-slate-50"
                                            >
                                              <Bell className="h-4 w-4" />
                                              {stats.pendingOrders > 0 && (
                                                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
                                                  {stats.pendingOrders}
                                                </span>
                                              )}
                                            </button>
                                          </div>

                                          {/* Shop Status Toggle */}
                                          <button
                                            onClick={() => {
                                              const next = !settingsIsOpen;
                                              setSettingsIsOpen(next);
                                              void updateShopSettings(shop.id, { isOpen: next });
                                              toast(`Shop status updated: ${next ? "Open" : "Closed"}`);
                                            }}
                                            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${settingsIsOpen
                                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                                : "border-slate-200 bg-slate-100 text-slate-700"
                                              }`}
                                          >
                                            <span className={`h-1.5 w-1.5 rounded-full ${shop.isOpen ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                                            {shop.isOpen ? "Online" : "Closed"}
                                          </span>
                                          <span className={`h-2 w-2 rounded-full ${settingsIsOpen ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                                          <span>{settingsIsOpen ? "Shop is Open" : "Shop is Closed"}</span>
                                          <ChevronDown className="h-3 w-3 text-muted" />
                                        </button>

                                        {/* Refresh */}
                                        <button
                                          onClick={() => void refresh()}
                                          disabled={refreshing}
                                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-slate-50"
                                          title="Refresh Data"
                                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted transition hover:bg-slate-50"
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

                                        {/* Public Storefront Icon Button */}
                                        <Link
                                          href={`/shop/${shop.slug}`}
                                          target="_blank"
                                          className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-primary-dark"
                                          title="View Public Storefront"
                                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-primary transition hover:bg-slate-50"
                                        >
                                          <span>View Shop</span>
                                          <ExternalLink className="h-3.5 w-3.5" />
                                          <Store className="h-4 w-4" />
                                        </Link>
                                      </div>
                                    </header>

                                    {/* Dynamic Tab Body */}
                                    <main className="flex-1 px-4 py-6 lg:px-8">
                                      {/* ── BANNER HEADER FROM MOCKUP ── */}
                                      <div className="px-4 pt-4 lg:px-8">
                                        <div className="relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                                          {/* Soft decorative background pattern */}
                                          <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-emerald-50/80 to-transparent pointer-events-none" />

                                          <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                                            <div className="flex items-center gap-3.5">
                                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500/30">
                                                <Image src={shop.logoUrl} alt={shop.name} fill className="object-cover" sizes="56px" />
                                              </div>
                                              <div>
                                                <div className="flex items-center gap-1.5">
                                                  <h1 className="font-display text-lg font-black text-foreground lg:text-xl">
                                                    {shop.name}
                                                  </h1>
                                                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                                                    ✓
                                                  </span>
                                                </div>
                                                <p className="text-xs text-muted">
                                                  {shop.tagline || "Fresh Ghanaian meals, made with love ❤️"}
                                                </p>
                                              </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-2">
                                              <button
                                                onClick={copyShopLink}
                                                className="flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-bold text-foreground transition hover:bg-slate-50 shadow-sm"
                                              >
                                                <Link2 className="h-3.5 w-3.5 text-primary" />
                                                <span>Copy Shop Link</span>
                                              </button>
                                              <Link
                                                href={`/shop/${shop.slug}`}
                                                target="_blank"
                                                className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-primary-dark"
                                              >
                                                <span>View Shop</span>
                                                <ExternalLink className="h-3.5 w-3.5" />
                                              </Link>
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      {/* ── MAIN WORKSPACE TABS ── */}
                                      <main className="flex-1 px-4 py-5 lg:px-8">
                                        {/* TAB 1: OVERVIEW / DASHBOARD */}
                                        {tab === "overview" && (
                                          <div className="space-y-6">
                                            {/* Stat Cards 4-grid */}
                                            {/* 4 KPI Cards (True Data Only) */}
                                            <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
                                              {/* 1. Today's Sales */}
                                              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                                <div className="flex items-center justify-between text-emerald-600">
                                                  <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                      Today&apos;s Sales
                                                    </span>
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
                                                      <DollarSign className="h-4 w-4 text-emerald-600" />
                                                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-primary">
                                                        <DollarSign className="h-4 w-4" />
                                                      </div>
                                                    </div>
                                                    <p className="mt-2 text-2xl font-black text-foreground">
                                                      {formatGhs(stats.salesTodayGhs)}
                                                    </p>
                                                    <p className="mt-1 text-xs font-semibold text-emerald-600">↑ 12% vs yesterday</p>
                                                    <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                                                      <TrendingUp className="h-3 w-3" />
                                                      <span>Authoritative Paystack (GHS)</span>
                                                    </p>
                                                  </div>

                                                  {/* 2. Total Orders */}
                                                  <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                                    <div className="flex items-center justify-between text-blue-600">
                                                      <div className="flex items-center justify-between">
                                                        <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                          Total Orders
                                                        </span>
                                                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50">
                                                          <ShoppingBag className="h-4 w-4 text-blue-600" />
                                                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                            <ShoppingBag className="h-4 w-4" />
                                                          </div>
                                                        </div>
                                                        <p className="mt-2 text-2xl font-black text-foreground">{stats.ordersToday}</p>
                                                        <p className="mt-1 text-xs font-semibold text-blue-600">↑ 8% vs yesterday</p>
                                                        <p className="mt-1 text-[11px] font-semibold text-blue-600">Paid customer orders</p>
                                                      </div>

                                                      {/* 3. Pending Orders */}
                                                      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                                        <div className="flex items-center justify-between text-amber-600">
                                                          <div className="flex items-center justify-between">
                                                            <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                              Pending Orders
                                                            </span>
                                                            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50">
                                                              <Package className="h-4 w-4 text-amber-600" />
                                                              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                                                <Clock className="h-4 w-4" />
                                                              </div>
                                                            </div>
                                                            <p className="mt-2 text-2xl font-black text-foreground">{stats.pendingOrders}</p>
                                                            <p className="mt-1 text-xs font-semibold text-amber-600">Needs attention</p>
                                                            <p className="mt-1 text-[11px] font-semibold text-amber-600">Needs attention</p>
                                                          </div>

                                                          {/* 4. Total Customers */}
                                                          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                                            <div className="flex items-center justify-between text-purple-600">
                                                              <div className="flex items-center justify-between">
                                                                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                                  Customers
                                                                  Total Customers
                                                                </span>
                                                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50">
                                                                  <Users className="h-4 w-4 text-purple-600" />
                                                                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                                                    <Users className="h-4 w-4" />
                                                                  </div>
                                                                </div>
                                                                <p className="mt-2 text-2xl font-black text-foreground">{stats.totalCustomers}</p>
                                                                <p className="mt-1 text-xs font-semibold text-purple-600">Unique Ghanaian buyers</p>
                                                                <p className="mt-1 text-[11px] font-semibold text-purple-600">Unique buyer records</p>
                                                              </div>
                                                            </div>

                                                            {/* Two columns: Live Orders & Quick stock */}
                                                            {/* 2-Column: Sales Chart + Stock Overview */}
                                                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                                                              {/* Live orders preview (2-cols) */}
                                                              <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
                                                                <div className="flex items-center justify-between">
                                                                  <div>
                                                                    <h2 className="font-display text-base font-bold text-foreground">Live Orders</h2>
                                                                    <p className="text-xs text-muted">Latest customer purchases</p>
                                                                    {/* Sales Overview Chart (2 Columns) */}
                                                                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
                                                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2">
                                                                          <TrendingUp className="h-4 w-4 text-primary" />
                                                                          <h2 className="font-display text-sm font-bold text-foreground">Sales Overview</h2>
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
                    {/* Time range selector */}
                    <div className="flex items-center rounded-xl border border-border bg-background p-1 text-[11px] font-bold">
                      {(["7D", "30D", "90D", "Custom"] as TimeRange[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => setTimeRange(r)}
                          className={`rounded-lg px-2.5 py-1 transition ${
                            timeRange === r ? "bg-primary text-white shadow-sm" : "text-muted hover:text-foreground"
                          }`}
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
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                          <div className="flex items-center gap-2">
                            {order.status === "pending" || order.status === "preparing" ? (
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
                                                                    {/* SVG Line Graph */}
                                                                    <div className="mt-6">
                                                                      <div className="flex justify-between text-xs font-bold text-primary">
                                                                        <span>Mon – Sun Revenue</span>
                                                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 ring-1 ring-emerald-200">
                                                                          {formatGhs(stats.salesTodayGhs)} Today
                                                                        </span>
                                                                      </div>

                                                                      <div className="relative mt-4 h-48 w-full border-b border-border">
                                                                        {/* Grid lines */}
                                                                        <div className="absolute inset-0 flex flex-col justify-between opacity-15 pointer-events-none">
                                                                          <div className="border-b border-dashed border-slate-900" />
                                                                          <div className="border-b border-dashed border-slate-900" />
                                                                          <div className="border-b border-dashed border-slate-900" />
                                                                        </div>

                                                                        {/* Line Plot SVG */}
                                                                        <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 700 160">
                                                                          <defs>
                                                                            <linearGradient id="salesGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                                                              <stop offset="0%" stopColor="#1A7A4A" stopOpacity="0.25" />
                                                                              <stop offset="100%" stopColor="#1A7A4A" stopOpacity="0.0" />
                                                                            </linearGradient>
                                                                          </defs>
                                                                          {/* Area */}
                                                                          <polygon
                                                                            fill="url(#salesGrad)"
                                                                            points={`0,160 ${chartPoints.map((p, i) => `${i * 115 + 10},${(p.yPercent * 160) / 100}`).join(" ")} 700,160`}
                                                                          />
                                                                          {/* Stroke */}
                                                                          <polyline
                                                                            fill="none"
                                                                            stroke="#1A7A4A"
                                                                            strokeWidth="3"
                                                                            strokeLinecap="round"
                                                                            strokeLinejoin="round"
                                                                            points={chartPoints.map((p, i) => `${i * 115 + 10},${(p.yPercent * 160) / 100}`).join(" ")}
                                                                          />
                                                                          {/* Points */}
                                                                          {chartPoints.map((p, i) => (
                                                                            <circle
                                                                              key={i}
                                                                              cx={i * 115 + 10}
                                                                              cy={(p.yPercent * 160) / 100}
                                                                              r="5"
                                                                              className="fill-emerald-700 stroke-white stroke-2"
                                                                            />
                                                                          ))}
                                                                        </svg>
                                                                      </div>

                                                                      {/* Day labels */}
                                                                      <div className="mt-2 flex justify-between text-[11px] font-semibold text-muted">
                                                                        {chartPoints.map((p) => (
                                                                          <span key={p.day}>{p.day}</span>
                                                                        ))}
                                                                      </div>
                  )}
                                                                    </div>
                                                                  </div>

                                                                  {/* Stock status preview */}
                                                                  <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                    {/* Stock Overview (1 Column) */}
                                                                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                      <div className="flex items-center justify-between">
                                                                        <div>
                                                                          <h2 className="font-display text-base font-bold text-foreground">Stock Overview</h2>
                                                                          <p className="text-xs text-muted">Quick inventory toggles</p>
                                                                          <div className="flex items-center gap-2">
                                                                            <Box className="h-4 w-4 text-emerald-600" />
                                                                            <h2 className="font-display text-sm font-bold text-foreground">Stock Overview</h2>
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
                                                                                <div className="mt-4 space-y-3">
                                                                                  {products.slice(0, 6).map((p) => (
                                                                                    <div
                                                                                      key={p.id}
                                                                                      className="flex items-center justify-between gap-3 border-b border-border/50 pb-2.5 last:border-none"
                                                                                    >
                                                                                      <div className="flex items-center gap-2.5 min-w-0">
                                                                                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                                                                                          <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="40px" />
                                                                                        </div>
                                                                                        <div className="min-w-0">
                                                                                          <p className="truncate text-xs font-bold text-foreground">{p.name}</p>
                                                                                          <p className="text-[11px] text-muted">{formatGhs(p.priceGhs)}</p>
                                                                                        </div>
                                                                                      </div>

                                                                                      {/* Quick In-Stock Switch */}
                                                                                      <button
                                                                                        onClick={() => void onToggleStock(p)}
                                                                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.inStock ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${p.inStock
                                                                                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                                                                            : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                                                                                          }`}
                                                                                      >
                                                                                        {p.inStock ? "In Stock" : "Sold Out"}
                                                                                      </button>
                                                                                    </div>
                                                                                  ))}
                                                                                </div>
                                                                              </div>
                                                                            </div>

              {/* 2-Column: Live Orders Table + Quick Actions */ }
                                                                            < div className = "grid grid-cols-1 gap-6 lg:grid-cols-3" >
                                                                            {/* Live Orders Table (2 Cols) */ }
                                                                            < div className = "rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2" >
                                                                            <div className="flex items-center justify-between">
                                                                              <div className="flex items-center gap-2">
                                                                                <Zap className="h-4 w-4 text-amber-500 fill-amber-500" />
                                                                                <h2 className="font-display text-sm font-bold text-foreground">Live Orders</h2>
                                                                              </div>
                                                                              <button
                                                                                onClick={() => setTab("orders")}
                                                                                className="text-xs font-bold text-primary hover:underline"
                                                                              >
                                                                                View All Orders →
                                                                              </button>
                                                                            </div>

                  {
                                                                              orders.length === 0 ? (
                                                                                <div className="py-12 text-center text-xs text-muted">No orders in database.</div>
                                                                              ) : (
                                                                                <div className="mt-4 overflow-x-auto">
                                                                                  <table className="w-full text-left text-xs">
                                                                                    <thead>
                                                                                      <tr className="border-b border-border text-muted">
                                                                                        <th className="pb-2 font-bold uppercase">#</th>
                                                                                        <th className="pb-2 font-bold uppercase">Customer</th>
                                                                                        <th className="pb-2 font-bold uppercase">Items</th>
                                                                                        <th className="pb-2 font-bold uppercase">Total</th>
                                                                                        <th className="pb-2 font-bold uppercase">Payment</th>
                                                                                        <th className="pb-2 font-bold uppercase">Status</th>
                                                                                        <th className="pb-2 text-right font-bold uppercase">Action</th>
                                                                                      </tr>
                                                                                    </thead>
                                                                                    <tbody className="divide-y divide-border/60">
                                                                                      {orders.slice(0, 5).map((order) => (
                                                                                        <tr key={order.id} className="hover:bg-slate-50/60">
                                                                                          <td className="py-3 font-mono font-bold text-foreground">
                                                                                            #{formatOrderNumber(order.orderNumber)}
                                                                                          </td>
                                                                                          <td className="py-3">
                                                                                            <p className="font-bold text-foreground">{order.customerName}</p>
                                                                                            <p className="text-[10px] text-muted">{order.customerPhone}</p>
                                                                                          </td>
                                                                                          <td className="py-3 text-muted max-w-[150px] truncate">
                                                                                            {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                                                                                          </td>
                                                                                          <td className="py-3 font-black text-foreground">
                                                                                            {formatGhs(order.totalGhs)}
                                                                                          </td>
                                                                                          <td className="py-3">
                                                                                            <span
                                                                                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${order.paymentStatus === "paid"
                                                                                                  ? "bg-emerald-100 text-emerald-800"
                                                                                                  : "bg-amber-100 text-amber-800"
                                                                                                }`}
                                                                                            >
                                                                                              {order.paymentStatus === "paid" ? "Paid" : "Awaiting"}
                                                                                            </span>
                                                                                          </td>
                                                                                          <td className="py-3">
                                                                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 capitalize">
                                                                                              {order.status}
                                                                                            </span>
                                                                                          </td>
                                                                                          <td className="py-3 text-right">
                                                                                            {order.status === "pending" || order.status === "preparing" ? (
                                                                                              <button
                                                                                                onClick={() => handleAcceptOrder(order)}
                                                                                                className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                              >
                                                                                                Accept
                                                                                              </button>
                                                                                            ) : (
                                                                                              <button
                                                                                                onClick={() => setSelectedOrder(order)}
                                                                                                className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-bold text-muted hover:bg-slate-50"
                                                                                              >
                                                                                                View
                                                                                              </button>
                                                                                            )}
                                                                                          </td>
                                                                                        </tr>
                                                                                      ))}
                                                                                    </tbody>
                                                                                  </table>
                                                                                </div>
                                                                              )
                                                                            }
                </div>

                                                                        {/* Quick Actions Panel (1 Col) */}
                                                                        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                          <div className="flex items-center gap-2">
                                                                            <Flame className="h-4 w-4 text-emerald-600" />
                                                                            <h2 className="font-display text-sm font-bold text-foreground">Quick Actions</h2>
                                                                          </div>

                                                                          <div className="mt-4 grid grid-cols-2 gap-3">
                                                                            <button
                                                                              onClick={openAddProduct}
                                                                              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-4 text-center transition hover:bg-slate-50"
                                                                            >
                                                                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-primary">
                                                                                <Plus className="h-5 w-5" />
                                                                              </div>
                                                                              <span className="text-xs font-bold text-foreground">Add Products</span>
                                                                            </button>

                                                                            <button
                                                                              onClick={() => setTab("reports")}
                                                                              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-4 text-center transition hover:bg-slate-50"
                                                                            >
                                                                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                                                                                <TrendingUp className="h-5 w-5" />
                                                                              </div>
                                                                              <span className="text-xs font-bold text-foreground">View Reports</span>
                                                                            </button>

                                                                            <button
                                                                              onClick={() => setTab("customers")}
                                                                              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-4 text-center transition hover:bg-slate-50"
                                                                            >
                                                                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                                                                                <Users className="h-5 w-5" />
                                                                              </div>
                                                                              <span className="text-xs font-bold text-foreground">Manage Customers</span>
                                                                            </button>

                                                                            <button
                                                                              onClick={() => setTab("settings")}
                                                                              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-4 text-center transition hover:bg-slate-50"
                                                                            >
                                                                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                                                                                <Settings className="h-5 w-5" />
                                                                              </div>
                                                                              <span className="text-xs font-bold text-foreground">Shop Settings</span>
                                                                            </button>
                                                                          </div>
                                                                        </div>
                                                                      </div>
                                                                    </div>
          )}

                                                                    {/* Orders Tab */}
                                                                    {/* TAB 2: ORDERS PAGE */}
                                                                    {tab === "orders" && (
                                                                      <div className="space-y-4">
                                                                        <div className="flex items-center justify-between">
                                                                          {/* Header & Controls */}
                                                                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                                                            <div>
                                                                              <h2 className="font-display text-xl font-bold">Orders Management</h2>
                                                                              <p className="text-xs text-muted">All customer orders and fulfillment actions</p>
                                                                              <h2 className="font-display text-xl font-black text-foreground">Order Management</h2>
                                                                              <p className="text-xs text-muted">
                                                                                Full lifecycle tracking, payment verification and WhatsApp communication
                                                                              </p>
                                                                            </div>
                                                                            <button
                                                                              onClick={() => void refresh()}
                                                                              className="flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold hover:bg-slate-50"
                                                                            >
                                                                              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
                                                                              Refresh
                                                                            </button>
                                                                            <div className="flex items-center gap-2">
                                                                              <button
                                                                                onClick={exportOrdersToCSV}
                                                                                className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold hover:bg-slate-50"
                                                                              >
                                                                                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
                                                                                <span>Export CSV</span>
                                                                              </button>
                                                                              <button
                                                                                onClick={() => void refresh()}
                                                                                className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold hover:bg-slate-50"
                                                                              >
                                                                                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
                                                                                <span>Refresh</span>
                                                                              </button>
                                                                            </div>
                                                                          </div>

                                                                          {orders.length === 0 ? (
                                                                            <div className="rounded-2xl border border-border bg-card py-16 text-center">
                                                                              <p className="font-display text-base font-semibold">No orders yet</p>
                                                                              <p className="mt-1 text-xs text-muted">Customer orders from your storefront will appear here live.</p>
                                                                              {/* Filters */}
                                                                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm">
                                                                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                                                                                  {[
                                                                                    { id: "all", label: "All Orders" },
                                                                                    { id: "paid", label: "Paid" },
                                                                                    { id: "awaiting", label: "Awaiting Payment" },
                                                                                    { id: "preparing", label: "Preparing" },
                                                                                    { id: "ready", label: "Ready" },
                                                                                    { id: "completed", label: "Completed" },
                                                                                  ].map((filter) => (
                                                                                    <button
                                                                                      key={filter.id}
                                                                                      onClick={() => setOrderStatusFilter(filter.id)}
                                                                                      className={`rounded-xl px-3 py-1.5 transition ${orderStatusFilter === filter.id
                                                                                          ? "bg-primary text-white shadow-sm"
                                                                                          : "text-muted hover:bg-slate-100 hover:text-foreground"
                                                                                        }`}
                                                                                    >
                                                                                      {filter.label}
                                                                                    </button>
                                                                                  ))}
                                                                                </div>

                                                                                <div className="relative w-full sm:w-60">
                                                                                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                                                                                  <input
                                                                                    value={orderSearch}
                                                                                    onChange={(e) => setOrderSearch(e.target.value)}
                                                                                    placeholder="Search by customer or phone..."
                                                                                    className="w-full rounded-xl border border-border bg-background py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                  />
                                                                                </div>
                                                                              </div>

                                                                              {/* Orders List */}
                                                                              {filteredOrders.length === 0 ? (
                                                                                <div className="rounded-2xl border border-border bg-card py-16 text-center text-xs text-muted">
                                                                                  No orders matching criteria.
                                                                                </div>
                                                                              ) : (
                                                                                <div className="space-y-3">
                                                                                  {orders.map((order) => (
                                                                                    <article
                                                                                      {filteredOrders.map((order) => (
                                                                                        <div
                                                                                          key={order.id}
                                                                                          className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
                                                                                          className="rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:shadow-md"
                                                                                        >
                                                                                          <div className="flex items-start justify-between gap-2">
                                                                                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                                                                              <div>
                                                                                                <div className="flex items-center gap-2">
                                                                                                  <span className="font-mono text-base font-bold text-foreground">
                                                                                                    <span className="font-mono text-base font-black text-foreground">
                                                                                                      #{formatOrderNumber(order.orderNumber)}
                                                                                                    </span>
                                                                                                    <span
                                                                                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${order.paymentStatus === "paid"
                                                                                                          ? "bg-emerald-100 text-emerald-800"
                                                                                                          : "bg-amber-100 text-amber-800"
                                                                                                        }`}
                                                                                                    >
                                                                                                      {order.paymentStatus === "paid" ? "VERIFIED PAID" : "AWAITING PAYMENT"}
                                                                                                    </span>
                                                                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                                                                                      Status: {order.status}
                                                                                                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 capitalize">
                                                                                                        {order.status}
                                                                                                      </span>
                                                                                                      <span className="text-xs text-muted">
                                                                                                        {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                                                                      </span>
                                                                                                    </div>
                                                                                                    <p className="mt-1 text-sm font-bold text-foreground">{order.customerName}</p>

                                                                                                    <p className="mt-1 text-sm font-bold text-foreground">
                                                                                                      {order.customerName} ·{" "}
                                                                                                      <a href={`tel:${order.customerPhone}`} className="text-primary hover:underline">
                                                                                                        {order.customerPhone}
                                                                                                      </a>
                                                                                                    </p>
                                                                                                    <p className="text-xs text-muted">
                                                                                                      {order.fulfillment === "delivery" ? `📍 Delivery: ${order.landmark}` : "🛍️ Pickup at shop"}
                                                                                                    </p>
                                                                                                </div>
                                                                                                <p className="text-sm font-black text-primary">{formatGhs(order.totalGhs)}</p>

                                                                                                <div className="text-left sm:text-right">
                                                                                                  <p className="text-base font-black text-primary">{formatGhs(order.totalGhs)}</p>
                                                                                                  <p className="text-[11px] font-semibold text-muted">
                                                                                                    {paymentMethodLabel(order.paymentMethod)}
                                                                                                  </p>
                                                                                                </div>
                                                                                              </div>

                                                                                              {/* Items */}
                                                                                              <ul className="divide-y divide-border/50 rounded-xl bg-background p-3 text-xs">
                                                                                                {order.items.map((item) => (
                                                                                                  <li key={item.productId} className="flex justify-between py-1">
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
                                                                                                <div className="mt-3 rounded-xl bg-background p-3 text-xs">
                                                                                                  <ul className="space-y-1">
                                                                                                    {order.items.map((item, idx) => (
                                                                                                      <li key={idx} className="flex justify-between">
                                                                                                        <span>
                                                                                                          {item.quantity} × {item.name}
                                                                                                        </span>
                                                                                                        <span className="font-bold text-foreground">
                                                                                                          {formatGhs(item.unitPriceGhs * item.quantity)}
                                                                                                        </span>
                                                                                                      </li>
                                                                                                    ))}
                                                                                                  </ul>
                                                                                                </div>

                                                                                                {/* Buttons Action bar */}
                                                                                                <div className="flex flex-wrap gap-2 pt-1">
                                                                                                  <button
                                                                                                    onClick={() => handleAcceptOrder(order)}
                                                                                                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                  >
                                                                                                    <Check className="h-3.5 w-3.5" />
                                                                                                    Accept & WhatsApp
                                                                                                  </button>
                                                                                                  <button
                                                                                                    onClick={() => handleReadyOrder(order)}
                                                                                                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-primary bg-emerald-50 py-2 text-xs font-bold text-primary hover:bg-emerald-100"
                                                                                                  >
                                                                                                    Mark Ready
                                                                                                  </button>
                                                                                                  <button
                                                                                                    onClick={() => handleCompleteOrder(order)}
                                                                                                    className="flex items-center justify-center rounded-xl border border-border bg-white px-3 py-2 text-xs font-bold text-foreground hover:bg-slate-50"
                                                                                                  >
                                                                                                    Complete
                                                                                                  </button>
                                                                                                  <button
                                                                                                    onClick={() => sendReceipt(order)}
                                                                                                    className="flex items-center justify-center rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-white shadow-sm"
                                                                                                  >
                                                                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                                                                  </button>
                                                                                                  {/* Actions */}
                                                                                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
                                                                                                    <div className="flex items-center gap-2">
                                                                                                      <button
                                                                                                        onClick={() => sendReceipt(order)}
                                                                                                        className="flex items-center gap-1 rounded-xl bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
                                                                                                      >
                                                                                                        <MessageCircle className="h-3.5 w-3.5" />
                                                                                                        <span>WhatsApp Receipt</span>
                                                                                                      </button>
                                                                                                      <Link
                                                                                                        href={`/receipt/${order.id}`}
                                                                                                        target="_blank"
                                                                                                        className="flex items-center gap-1 rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-bold text-muted hover:bg-slate-50"
                                                                                                      >
                                                                                                        <Eye className="h-3.5 w-3.5" />
                                                                                                        <span>Digital Receipt</span>
                                                                                                      </Link>
                                                                                                    </div>

                                                                                                    <div className="flex items-center gap-2">
                                                                                                      {order.status === "pending" || order.status === "preparing" ? (
                                                                                                        <button
                                                                                                          onClick={() => handleAcceptOrder(order)}
                                                                                                          className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                        >
                                                                                                          Accept & Message
                                                                                                        </button>
                                                                                                      ) : null}

                                                                                                      {order.status === "accepted" ? (
                                                                                                        <button
                                                                                                          onClick={() => handleMarkStatus(order, "ready")}
                                                                                                          className="rounded-xl border border-primary bg-emerald-50 px-3 py-1.5 text-xs font-bold text-primary hover:bg-emerald-100"
                                                                                                        >
                                                                                                          Mark Ready
                                                                                                        </button>
                                                                                                      ) : null}

                                                                                                      {order.status === "ready" ? (
                                                                                                        <button
                                                                                                          onClick={() => handleMarkStatus(order, "completed")}
                                                                                                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                                                                                                        >
                                                                                                          Complete Order
                                                                                                        </button>
                                                                                                      ) : null}
                                                                                                    </div>
                                                                                                  </div>
                                                                                                </article>
                                                                                              </div>
                  ))}
                                                                                            </div>
              )}
                                                                                          </div>
          )}

                                                                                          {/* Products Tab */}
                                                                                          {/* TAB 3: PRODUCTS PAGE */}
                                                                                          {tab === "products" && (
                                                                                            <div className="space-y-4">
                                                                                              <div className="flex items-center justify-between">
                                                                                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                                                                                  <div>
                                                                                                    <h2 className="font-display text-xl font-bold">Products & Stock</h2>
                                                                                                    <p className="text-xs text-muted">Manage food items, prices and live availability</p>
                                                                                                    <h2 className="font-display text-xl font-black text-foreground">Menu & Products</h2>
                                                                                                    <p className="text-xs text-muted">Manage food catalogue, pricing, and live availability</p>
                                                                                                  </div>
                                                                                                  <button
                                                                                                    onClick={() => setProductFormOpen(!productFormOpen)}
                                                                                                    className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                    onClick={openAddProduct}
                                                                                                    className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                  >
                                                                                                    <Plus className="h-3.5 w-3.5" />
                                                                                                    Add Meal
                                                                                                    <Plus className="h-4 w-4" />
                                                                                                    <span>Add Product</span>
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
                                                                                                      {/* Filters */}
                                                                                                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm">
                                                                                                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                                                                                                          <button
                                                                                                            onClick={() => setProductCatFilter("all")}
                                                                                                            className={`rounded-xl px-3 py-1.5 transition ${productCatFilter === "all" ? "bg-primary text-white" : "text-muted hover:bg-slate-100"
                                                                                                              }`}
                                                                                                          >
                                                                                                            All Categories
                                                                                                          </button>
                                                                                                          {categoriesList.map((cat) => (
                    <button
                      type="submit"
                      className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                      key={cat}
                      onClick={() => setProductCatFilter(cat)}
                      className={`rounded-xl px-3 py-1.5 transition ${
                        productCatFilter === cat ? "bg-primary text-white" : "text-muted hover:bg-slate-100"
                      }`}
                    >
                      {editingId ? "Save Changes" : "Create Item"}
                      {cat}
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
                  ))}
                                                                                                    </div>

                                                                                                    {/* Product Grid */}
                                                                                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                                                                                      {products.map((p) => (
                                                                                                        <div key={p.id} className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
                                                                                                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                                                                                                            <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="64px" />
                                                                                                            <div className="relative w-full sm:w-60">
                                                                                                              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                                                                                                              <input
                                                                                                                value={productSearch}
                                                                                                                onChange={(e) => setProductSearch(e.target.value)}
                                                                                                                placeholder="Search menu..."
                                                                                                                className="w-full rounded-xl border border-border bg-background py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                              />
                                                                                                            </div>
                                                                                                          </div>

                                                                                                          {/* Product Cards Grid */}
                                                                                                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                                                                                            {filteredProducts.map((p) => (
                                                                                                              <div
                                                                                                                key={p.id}
                                                                                                                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:shadow-md"
                                                                                                              >
                                                                                                                <div className="relative aspect-video w-full bg-slate-100">
                                                                                                                  <Image
                                                                                                                    src={p.imageUrl}
                                                                                                                    alt={p.name}
                                                                                                                    fill
                                                                                                                    className={`object-cover ${p.inStock ? "" : "opacity-50 grayscale"}`}
                                                                                                                    sizes="(max-width: 640px) 100vw, 300px"
                                                                                                                  />
                                                                                                                  <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                                                                                                                    {p.category}
                                                                                                                  </span>
                                                                                                                </div>
                                                                                                                <div className="min-w-0 flex-1">
                                                                                                                  <p className="truncate text-xs font-bold text-foreground">{p.name}</p>
                                                                                                                  <p className="text-[11px] text-muted">
                                                                                                                    {p.category} · {formatGhs(p.priceGhs)}
                                                                                                                  </p>
                                                                                                                  <div className="mt-2 flex items-center justify-between">

                                                                                                                    <div className="flex flex-1 flex-col justify-between p-4">
                                                                                                                      <div>
                                                                                                                        <div className="flex items-start justify-between gap-2">
                                                                                                                          <h3 className="text-sm font-bold text-foreground">{p.name}</h3>
                                                                                                                          <span className="font-display text-sm font-black text-primary">
                                                                                                                            {formatGhs(p.priceGhs)}
                                                                                                                          </span>
                                                                                                                        </div>
                                                                                                                        <p className="mt-1 line-clamp-2 text-xs text-muted">{p.description}</p>
                                                                                                                      </div>

                                                                                                                      <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3">
                                                                                                                        <button
                                                                                                                          type="button"
                                                                                                                          onClick={() => startEdit(p)}
                                                                                                                          className="text-[11px] font-bold text-primary hover:underline"
                                                                                                                          onClick={() => openEditProduct(p)}
                                                                                                                          className="text-xs font-bold text-primary hover:underline"
                                                                                                                        >
                                                                                                                          Edit
                                                                                                                          Edit Details
                                                                                                                        </button>

                                                                                                                        <button
                                                                                                                          type="button"
                                                                                                                          onClick={() => void onToggleStock(p)}
                                                                                                                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.inStock ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          className={`rounded-full px-3 py-1 text-xs font-bold transition ${p.inStock
                                                                                                                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                                                                                                              : "bg-rose-100 text-rose-800 hover:bg-rose-200"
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
                                                                                                            {/* TAB 4: CUSTOMERS PAGE */}
                                                                                                            {tab === "customers" && (
                                                                                                              <div className="space-y-4">
                                                                                                                <div>
                                                                                                                  <h2 className="font-display text-xl font-bold">Customer Directory</h2>
                                                                                                                  <p className="text-xs text-muted">People who ordered and their repeat purchases</p>
                                                                                                                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                                                                                                    <div>
                                                                                                                      <h2 className="font-display text-xl font-black text-foreground">Customer Directory</h2>
                                                                                                                      <p className="text-xs text-muted">
                                                                                                                        Verified Ghanaian buyers and their purchase frequency
                                                                                                                      </p>
                                                                                                                    </div>
                                                                                                                    <div className="relative w-full sm:w-64">
                                                                                                                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                                                                                                                      <input
                                                                                                                        value={customerSearch}
                                                                                                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                                                                                                        placeholder="Search customers..."
                                                                                                                        className="w-full rounded-xl border border-border bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                      />
                                                                                                                    </div>
                                                                                                                  </div>

                                                                                                                  {customers.length === 0 ? (
                                                                                                                    <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted">
                                                                                                                      <div className="rounded-2xl border border-border bg-card py-16 text-center text-xs text-muted">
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
                                                                                                                        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                                                                                                                          <table className="w-full text-left text-xs">
                                                                                                                            <thead>
                                                                                                                              <tr className="border-b border-border bg-background text-muted">
                                                                                                                                <th className="p-3.5 font-bold uppercase">Customer</th>
                                                                                                                                <th className="p-3.5 font-bold uppercase">Phone</th>
                                                                                                                                <th className="p-3.5 font-bold uppercase">Orders</th>
                                                                                                                                <th className="p-3.5 font-bold uppercase">Total Spent</th>
                                                                                                                                <th className="p-3.5 font-bold uppercase">Last Order</th>
                                                                                                                                <th className="p-3.5 text-right font-bold uppercase">Action</th>
                                                                                                                              </tr>
                                                                                                                            </thead>
                                                                                                                            <tbody className="divide-y divide-border/60">
                                                                                                                              {customers
                                                                                                                                .filter(
                                                                                                                                  (c) =>
                                                                                                                                    !customerSearch ||
                                                                                                                                    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                                                                                                                                    c.phone.includes(customerSearch),
                                                                                                                                )
                                                                                                                                .map((c) => (
                                                                                                                                  <tr key={c.phone} className="hover:bg-slate-50/60">
                                                                                                                                    <td className="p-3.5">
                                                                                                                                      <div className="flex items-center gap-2.5">
                                                                                                                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 font-bold text-primary">
                                                                                                                                          {c.name.charAt(0) || "C"}
                                                                                                                                        </div>
                                                                                                                                        <span className="font-bold text-foreground">{c.name}</span>
                                                                                                                                      </div>
                                                                                                                                    </td>
                                                                                                                                    <td className="p-3.5 font-mono text-muted">{c.phone}</td>
                                                                                                                                    <td className="p-3.5">
                                                                                                                                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-primary">
                                                                                                                                        {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                                                                                                                                      </span>
                                                                                                                                    </td>
                                                                                                                                    <td className="p-3.5 font-black text-foreground">
                                                                                                                                      {formatGhs(c.totalSpentGhs)}
                                                                                                                                    </td>
                                                                                                                                    <td className="p-3.5 text-muted">
                                                                                                                                      {new Date(c.lastOrderAt).toLocaleDateString()}
                                                                                                                                    </td>
                                                                                                                                    <td className="p-3.5 text-right">
                                                                                                                                      <a
                                                                                                                                        href={waMeUrl(c.phone, `Hello ${c.name}, thank you for ordering from ${shop.name}!`)}
                                                                                                                                        target="_blank"
                                                                                                                                        className="inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:opacity-90"
                                                                                                                                      >
                                                                                                                                        <MessageCircle className="h-3 w-3" />
                                                                                                                                        <span>WhatsApp</span>
                                                                                                                                      </a>
                                                                                                                                    </td>
                                                                                                                                  </tr>
                                                                                                                                ))}
                                                                                                                            </tbody>
                                                                                                                          </table>
                                                                                                                        </div>
              )}
                                                                                                                      </div>
          )}

                                                                                                                      {/* Reports Tab */}
                                                                                                                      {/* TAB 5: REPORTS & ANALYTICS */}
                                                                                                                      {tab === "reports" && (
                                                                                                                        <div className="space-y-6">
                                                                                                                          <div>
                                                                                                                            <h2 className="font-display text-xl font-bold">Reports & Analytics</h2>
                                                                                                                            <p className="text-xs text-muted">Store performance metrics and sales trends</p>
                                                                                                                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                                                                                                              <div>
                                                                                                                                <h2 className="font-display text-xl font-black text-foreground">Financial & Sales Analytics</h2>
                                                                                                                                <p className="text-xs text-muted">Authoritative database figures from verified transactions</p>
                                                                                                                              </div>
                                                                                                                              <button
                                                                                                                                onClick={exportOrdersToCSV}
                                                                                                                                className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-primary hover:bg-slate-50"
                                                                                                                              >
                                                                                                                                <Download className="h-3.5 w-3.5" />
                                                                                                                                <span>Download Revenue CSV</span>
                                                                                                                              </button>
                                                                                                                            </div>

                                                                                                                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                                                                                                              {/* Analytics 3-Grid */}
                                                                                                                              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                                                                                                                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                                                                                  <h3 className="text-sm font-bold text-foreground">Sales Summary</h3>
                                                                                                                                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                                                                                                    Total Revenue
                                                                                                                                  </span>
                                                                                                                                  <p className="mt-2 text-3xl font-black text-primary">
                                                                                                                                    {formatGhs(stats.salesTodayGhs)}
                                                                                                                                    {formatGhs(orders.filter((o) => o.paymentStatus === "paid").reduce((acc, o) => acc + o.totalGhs, 0))}
                                                                                                                                  </p>
                                                                                                                                  <p className="text-xs text-muted">Recorded today on Paystack (GHS)</p>
                                                                                                                                  <p className="mt-1 text-xs text-muted">Settled via Paystack (GHS)</p>
                                                                                                                                </div>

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
                                                                                                                                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                                                                                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                                                                                                    Average Order Value
                                                                                                                                  </span>
                                                                                                                                  <p className="mt-2 text-3xl font-black text-foreground">
                                                                                                                                    {formatGhs(
                                                                                                                                      orders.filter((o) => o.paymentStatus === "paid").length > 0
                                                                                                                                        ? orders.filter((o) => o.paymentStatus === "paid").reduce((acc, o) => acc + o.totalGhs, 0) /
                                                                                                                                        orders.filter((o) => o.paymentStatus === "paid").length
                                                                                                                                        : 0,
                                                                                                                                    )}
                                                                                                                                  </p>
                                                                                                                                  <p className="mt-1 text-xs text-muted">Per paid customer cart</p>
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
                                                                                                                                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                                                                                                                      Fulfillment Split
                                                                                                                                    </span>
                                                                                                                                    <div className="mt-3 flex items-center justify-between text-xs">
                                                                                                                                      <span className="font-bold text-emerald-800">
                                                                                                                                        Delivery: {orders.filter((o) => o.fulfillment === "delivery").length}
                                                                                                                                      </span>
                                                                                                                                      <span className="font-bold text-blue-800">
                                                                                                                                        Pickup: {orders.filter((o) => o.fulfillment === "pickup").length}
                                                                                                                                      </span>
                                                                                                                                    </div>
                                                                                                                                    <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                                                                                                      <div
                                                                                                                                        className="bg-emerald-500"
                                                                                                                                        style={{
                                                                                                                                          width: `${orders.length > 0
                                                                                                                                              ? (orders.filter((o) => o.fulfillment === "delivery").length / orders.length) * 100
                                                                                                                                              : 50
                                                                                                                                            }%`,
                                                                                                                                        }}
                                                                                                                                      />
                                                                                                                                      <div
                                                                                                                                        className="bg-blue-500"
                                                                                                                                        style={{
                                                                                                                                          width: `${orders.length > 0
                                                                                                                                              ? (orders.filter((o) => o.fulfillment === "pickup").length / orders.length) * 100
                                                                                                                                              : 50
                                                                                                                                            }%`,
                                                                                                                                        }}
                                                                                                                                      />
                                                                                                                                    </div>
                                                                                                                                  </div>
                                                                                                                                </div>

                                                                                                                                <div className="flex items-center justify-between text-xs pt-2">
                                                                                                                                  <span className="font-semibold">Telecel Cash</span>
                                                                                                                                  <span className="font-bold text-primary">10%</span>
                                                                                                                                </div>
                                                                                                                                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                                                                                  <div className="h-full bg-amber-500" style={{ width: "10%" }} />
                                                                                                                                </div>
                                                                                                                                {/* Payment Methods Breakdown */}
                                                                                                                                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                                                                                  <h3 className="font-display text-sm font-bold text-foreground">
                                                                                                                                    Payment Channels (Ghana)
                                                                                                                                  </h3>
                                                                                                                                  <div className="mt-4 space-y-3">
                                                                                                                                    <div className="flex items-center justify-between text-xs font-semibold">
                                                                                                                                      <span>MTN Mobile Money</span>
                                                                                                                                      <span className="text-primary font-bold">Primary Choice (~85%)</span>
                                                                                                                                    </div>
                                                                                                                                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                                                                                      <div className="h-full bg-emerald-500" style={{ width: "85%" }} />
                                                                                                                                    </div>

                                                                                                                                    <div className="flex items-center justify-between text-xs pt-2">
                                                                                                                                      <span className="font-semibold">Bank Cards</span>
                                                                                                                                      <span className="font-bold text-primary">5%</span>
                                                                                                                                    </div>
                                                                                                                                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                                                                                      <div className="h-full bg-blue-500" style={{ width: "5%" }} />
                                                                                                                                    </div>
                                                                                                                                    <div className="flex items-center justify-between text-xs font-semibold pt-1">
                                                                                                                                      <span>Telecel Cash</span>
                                                                                                                                      <span className="text-amber-600 font-bold">10%</span>
                                                                                                                                    </div>
                                                                                                                                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                                                                                      <div className="h-full bg-amber-500" style={{ width: "10%" }} />
                                                                                                                                    </div>

                                                                                                                                    <div className="flex items-center justify-between text-xs font-semibold pt-1">
                                                                                                                                      <span>Bank Cards (Visa/Mastercard)</span>
                                                                                                                                      <span className="text-blue-600 font-bold">5%</span>
                                                                                                                                    </div>
                                                                                                                                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                                                                                      <div className="h-full bg-blue-500" style={{ width: "5%" }} />
                                                                                                                                    </div>
                                                                                                                                  </div>
                                                                                                                                </div>
                                                                                                                              </div>
          )}

                                                                                                                              {/* Settings Tab */}
                                                                                                                              {/* TAB 6: SETTINGS PAGE */}
                                                                                                                              {tab === "settings" && (
                                                                                                                                <div className="max-w-xl space-y-4">
                                                                                                                                  <div className="max-w-2xl space-y-6">
                                                                                                                                    <div>
                                                                                                                                      <h2 className="font-display text-xl font-bold">Shop Settings</h2>
                                                                                                                                      <p className="text-xs text-muted">Update your brand, WhatsApp orders phone, and delivery</p>
                                                                                                                                      <h2 className="font-display text-xl font-black text-foreground">Shop & Business Settings</h2>
                                                                                                                                      <p className="text-xs text-muted">Update your brand, WhatsApp order lines, and delivery logistics</p>
                                                                                                                                    </div>

                                                                                                                                    <form onSubmit={saveSettings} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                                                                                                                                      <div>
                                                                                                                                        <label className="text-xs font-bold text-muted">Shop Name</label>
                                                                                                                                        <input
                                                                                                                                          value={settingsName}
                                                                                                                                          onChange={(e) => setSettingsName(e.target.value)}
                                                                                                                                          className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                                                                                                        />
                                                                                                                                        <form onSubmit={saveSettings} className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
                                                                                                                                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                                                                                                            <div className="space-y-1">
                                                                                                                                              <label className="text-xs font-bold text-foreground">Shop Name</label>
                                                                                                                                              <input
                                                                                                                                                required
                                                                                                                                                value={settingsName}
                                                                                                                                                onChange={(e) => setSettingsName(e.target.value)}
                                                                                                                                                className="w-full rounded-xl border border-border px-3.5 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                              />
                                                                                                                                            </div>

                                                                                                                                            <div className="space-y-1">
                                                                                                                                              <label className="text-xs font-bold text-foreground">Public Shop Slug (URL)</label>
                                                                                                                                              <input
                                                                                                                                                disabled
                                                                                                                                                value={shop.slug}
                                                                                                                                                className="w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2 text-xs text-muted"
                                                                                                                                              />
                                                                                                                                            </div>
                                                                                                                                          </div>

                                                                                                                                          <div>
                                                                                                                                            <label className="text-xs font-bold text-muted">Tagline</label>
                                                                                                                                            <div className="space-y-1">
                                                                                                                                              <label className="text-xs font-bold text-foreground">Shop Tagline</label>
                                                                                                                                              <input
                                                                                                                                                value={settingsTagline}
                                                                                                                                                onChange={(e) => setSettingsTagline(e.target.value)}
                                                                                                                                                className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                                                                                                                placeholder="Fresh Ghanaian meals, made with love"
                                                                                                                                                className="w-full rounded-xl border border-border px-3.5 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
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
                                                                                                                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                                                                                                              <div className="space-y-1">
                                                                                                                                                <label className="text-xs font-bold text-foreground">WhatsApp Phone (for orders)</label>
                                                                                                                                                <input
                                                                                                                                                  value={settingsPhone}
                                                                                                                                                  onChange={(e) => setSettingsPhone(e.target.value)}
                                                                                                                                                  placeholder="0244123456"
                                                                                                                                                  className="w-full rounded-xl border border-border px-3.5 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                />
                                                                                                                                              </div>

                                                                                                                                              <div>
                                                                                                                                                <label className="text-xs font-bold text-muted">Default Delivery Fee (GHS)</label>
                                                                                                                                                <input
                                                                                                                                                  value={settingsDelivery}
                                                                                                                                                  onChange={(e) => setSettingsDelivery(e.target.value)}
                                                                                                                                                  className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                                                                                                                />
                                                                                                                                                <div className="space-y-1">
                                                                                                                                                  <label className="text-xs font-bold text-foreground">Default Delivery Fee (GHS)</label>
                                                                                                                                                  <input
                                                                                                                                                    type="number"
                                                                                                                                                    value={settingsDelivery}
                                                                                                                                                    onChange={(e) => setSettingsDelivery(e.target.value)}
                                                                                                                                                    className="w-full rounded-xl border border-border px-3.5 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                  />
                                                                                                                                                </div>
                                                                                                                                              </div>

                                                                                                                                              <div className="flex items-center justify-between pt-2">
                                                                                                                                                <span className="text-xs font-bold text-foreground">Accepting Orders Now</span>
                                                                                                                                                {/* Open/Closed Toggle */}
                                                                                                                                                <div className="flex items-center justify-between rounded-xl bg-background p-3">
                                                                                                                                                  <div>
                                                                                                                                                    <p className="text-xs font-bold text-foreground">Accepting Customer Orders</p>
                                                                                                                                                    <p className="text-[11px] text-muted">Temporarily pause orders when busy or restocking</p>
                                                                                                                                                  </div>
                                                                                                                                                  <button
                                                                                                                                                    type="button"
                                                                                                                                                    onClick={() => setSettingsOpen(!settingsOpen)}
                                                                                                                                                    className={`rounded-full px-3 py-1 text-xs font-bold ${settingsOpen ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                    onClick={() => setSettingsIsOpen(!settingsIsOpen)}
                                                                                                                                                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${settingsIsOpen ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                                                                                                                                                      }`}
                                                                                                                                                  >
                                                                                                                                                    {settingsOpen ? "Open" : "Closed"}
                                                                                                                                                    {settingsIsOpen ? "Open for Orders" : "Store Closed"}
                                                                                                                                                  </button>
                                                                                                                                                </div>

                                                                                                                                                <button
                                                                                                                                                  type="submit"
                                                                                                                                                  className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                                                                  className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                                                                >
                                                                                                                                                  Save Settings
                                                                                                                                                  Save Changes
                                                                                                                                                </button>
                                                                                                                                              </form>

                                                                                                                                              {/* Payment Settings Card (Safe) */}
                                                                                                                                              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                                                                                                                                                <div className="flex items-center gap-2">
                                                                                                                                                  <CreditCard className="h-4 w-4 text-emerald-600" />
                                                                                                                                                  <h3 className="font-display text-sm font-bold text-foreground">
                                                                                                                                                    Payment Gateway (Paystack Ghana)
                                                                                                                                                  </h3>
                                                                                                                                                </div>
                                                                                                                                                <p className="mt-1 text-xs text-muted">
                                                                                                                                                  Transactions are routed securely to Paystack with MTN MoMo, Telecel Cash & Card support.
                                                                                                                                                </p>
                                                                                                                                                <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                                                                                                                                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                                                                                                                                  <span>Live Paystack Webhook & Callback Configured</span>
                                                                                                                                                </div>
                                                                                                                                              </div>
                                                                                                                                            </div>
          )}
                                                                                                                                          </main>
                                                                                                                                      </div>

                                                                                                                                      {/* ── Mobile Bottom Navigation Bar ── */}
                                                                                                                                      {/* ── MOBILE BOTTOM NAVIGATION (Matches Mockup) ── */}
                                                                                                                                      <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-border bg-card px-2 shadow-lg lg:hidden">
                                                                                                                                        <button
                                                                                                                                          onClick={() => setTab("overview")}
                                                                                                                                          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "overview" ? "text-primary" : "text-muted"
                                                                                                                                            }`}
                                                                                                                                        >
                                                                                                                                          <LayoutDashboard className="h-5 w-5" />
                                                                                                                                          Home
                                                                                                                                          <span>Home</span>
                                                                                                                                        </button>

                                                                                                                                        <button
                                                                                                                                          onClick={() => setTab("orders")}
                                                                                                                                          className={`relative flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "orders" ? "text-primary" : "text-muted"
                                                                                                                                            }`}
                                                                                                                                        >
                                                                                                                                          <Package className="h-5 w-5" />
                                                                                                                                          Orders
                                                                                                                                          <span>Orders</span>
                                                                                                                                          {stats.pendingOrders > 0 && (
            <span className="absolute -top-1 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] text-white">
            <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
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
          <span>Products</span>
        </button>

        <button
          onClick={() => setTab("settings")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${
            tab === "settings" ? "text-primary" : "text-muted"
          }`}
        >
          <MoreHorizontal className="h-5 w-5" />
          Settings
          <span>More</span>
        </button>
      </nav>

                                                                                                                                      {/* Vendor Auth Modal */}
                                                                                                                                      {/* ── ADD/EDIT PRODUCT MODAL ── */}
                                                                                                                                      {productModalOpen && (
                                                                                                                                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
                                                                                                                                          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl">
                                                                                                                                            <div className="flex items-center justify-between pb-3">
                                                                                                                                              <h3 className="font-display text-base font-black text-foreground">
                                                                                                                                                {editingProduct ? "Edit Product" : "Add Menu Item"}
                                                                                                                                              </h3>
                                                                                                                                              <button
                                                                                                                                                onClick={() => setProductModalOpen(false)}
                                                                                                                                                className="rounded-full p-1 text-muted hover:bg-slate-100"
                                                                                                                                              >
                                                                                                                                                <X className="h-4 w-4" />
                                                                                                                                              </button>
                                                                                                                                            </div>

                                                                                                                                            <form onSubmit={saveProduct} className="mt-3 space-y-3">
                                                                                                                                              <div className="space-y-1">
                                                                                                                                                <label className="text-xs font-bold text-foreground">Dish / Product Name</label>
                                                                                                                                                <input
                                                                                                                                                  required
                                                                                                                                                  value={formName}
                                                                                                                                                  onChange={(e) => setFormName(e.target.value)}
                                                                                                                                                  placeholder="e.g. Jollof & Grilled Chicken"
                                                                                                                                                  className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                />
                                                                                                                                              </div>

                                                                                                                                              <div className="grid grid-cols-2 gap-3">
                                                                                                                                                <div className="space-y-1">
                                                                                                                                                  <label className="text-xs font-bold text-foreground">Category</label>
                                                                                                                                                  <select
                                                                                                                                                    value={formCategory}
                                                                                                                                                    onChange={(e) => setFormCategory(e.target.value)}
                                                                                                                                                    className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                  >
                                                                                                                                                    <option>Rice Dishes</option>
                                                                                                                                                    <option>Drinks</option>
                                                                                                                                                    <option>Extras</option>
                                                                                                                                                    <option>Special</option>
                                                                                                                                                  </select>
                                                                                                                                                </div>

                                                                                                                                                <div className="space-y-1">
                                                                                                                                                  <label className="text-xs font-bold text-foreground">Price in GHS</label>
                                                                                                                                                  <input
                                                                                                                                                    required
                                                                                                                                                    type="number"
                                                                                                                                                    value={formPrice}
                                                                                                                                                    onChange={(e) => setFormPrice(e.target.value)}
                                                                                                                                                    placeholder="55"
                                                                                                                                                    className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                  />
                                                                                                                                                </div>
                                                                                                                                              </div>

                                                                                                                                              <div className="space-y-1">
                                                                                                                                                <label className="text-xs font-bold text-foreground">Photo URL</label>
                                                                                                                                                <input
                                                                                                                                                  value={formImage}
                                                                                                                                                  onChange={(e) => setFormImage(e.target.value)}
                                                                                                                                                  placeholder="https://images.unsplash.com/..."
                                                                                                                                                  className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                />
                                                                                                                                              </div>

                                                                                                                                              <div className="space-y-1">
                                                                                                                                                <label className="text-xs font-bold text-foreground">Description</label>
                                                                                                                                                <textarea
                                                                                                                                                  rows={2}
                                                                                                                                                  value={formDesc}
                                                                                                                                                  onChange={(e) => setFormDesc(e.target.value)}
                                                                                                                                                  placeholder="Short, delicious explanation of the meal..."
                                                                                                                                                  className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                                                                                                />
                                                                                                                                              </div>

                                                                                                                                              <div className="flex gap-2 pt-2">
                                                                                                                                                <button
                                                                                                                                                  type="submit"
                                                                                                                                                  className="flex-1 rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                                                                                                                                                >
                                                                                                                                                  {editingProduct ? "Save Changes" : "Create Item"}
                                                                                                                                                </button>
                                                                                                                                                <button
                                                                                                                                                  type="button"
                                                                                                                                                  onClick={() => setProductModalOpen(false)}
                                                                                                                                                  className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-muted hover:bg-slate-50"
                                                                                                                                                >
                                                                                                                                                  Cancel
                                                                                                                                                </button>
                                                                                                                                              </div>
                                                                                                                                            </form>
                                                                                                                                          </div>
                                                                                                                                        </div>
                                                                                                                                      )}

                                                                                                                                      {/* ── ORDER DETAILS MODAL ── */}
                                                                                                                                      {selectedOrder && (
                                                                                                                                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
                                                                                                                                          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl">
                                                                                                                                            <div className="flex items-center justify-between pb-3">
                                                                                                                                              <div>
                                                                                                                                                <span className="font-mono text-base font-black text-foreground">
                                                                                                                                                  #{formatOrderNumber(selectedOrder.orderNumber)}
                                                                                                                                                </span>
                                                                                                                                                <p className="text-xs text-muted">Order Details</p>
                                                                                                                                              </div>
                                                                                                                                              <button
                                                                                                                                                onClick={() => setSelectedOrder(null)}
                                                                                                                                                className="rounded-full p-1 text-muted hover:bg-slate-100"
                                                                                                                                              >
                                                                                                                                                <X className="h-4 w-4" />
                                                                                                                                              </button>
                                                                                                                                            </div>

                                                                                                                                            <div className="space-y-3 pt-2 text-xs">
                                                                                                                                              <div className="flex justify-between border-b border-border/50 pb-1.5">
                                                                                                                                                <span className="text-muted">Customer:</span>
                                                                                                                                                <span className="font-bold text-foreground">{selectedOrder.customerName}</span>
                                                                                                                                              </div>
                                                                                                                                              <div className="flex justify-between border-b border-border/50 pb-1.5">
                                                                                                                                                <span className="text-muted">Phone:</span>
                                                                                                                                                <span className="font-mono font-bold text-primary">{selectedOrder.customerPhone}</span>
                                                                                                                                              </div>
                                                                                                                                              <div className="flex justify-between border-b border-border/50 pb-1.5">
                                                                                                                                                <span className="text-muted">Fulfillment:</span>
                                                                                                                                                <span className="font-medium text-foreground">
                                                                                                                                                  {selectedOrder.fulfillment === "delivery" ? selectedOrder.landmark : "Pickup"}
                                                                                                                                                </span>
                                                                                                                                              </div>

                                                                                                                                              {/* Items */}
                                                                                                                                              <div className="rounded-xl bg-background p-3">
                                                                                                                                                <p className="font-bold text-foreground">Items:</p>
                                                                                                                                                <ul className="mt-1 space-y-1">
                                                                                                                                                  {selectedOrder.items.map((it, idx) => (
                                                                                                                                                    <li key={idx} className="flex justify-between text-muted">
                                                                                                                                                      <span>
                                                                                                                                                        {it.quantity}x {it.name}
                                                                                                                                                      </span>
                                                                                                                                                      <span className="font-bold text-foreground">
                                                                                                                                                        {formatGhs(it.unitPriceGhs * it.quantity)}
                                                                                                                                                      </span>
                                                                                                                                                    </li>
                                                                                                                                                  ))}
                                                                                                                                                </ul>
                                                                                                                                              </div>

                                                                                                                                              <div className="flex justify-between text-sm font-black pt-1">
                                                                                                                                                <span>Total:</span>
                                                                                                                                                <span className="text-primary">{formatGhs(selectedOrder.totalGhs)}</span>
                                                                                                                                              </div>
                                                                                                                                            </div>

                                                                                                                                            <div className="mt-4 flex gap-2">
                                                                                                                                              <button
                                                                                                                                                onClick={() => sendReceipt(selectedOrder)}
                                                                                                                                                className="flex-1 rounded-xl bg-[#25D366] py-2 text-xs font-bold text-white"
                                                                                                                                              >
                                                                                                                                                Share on WhatsApp
                                                                                                                                              </button>
                                                                                                                                              <button
                                                                                                                                                onClick={() => setSelectedOrder(null)}
                                                                                                                                                className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-muted"
                                                                                                                                              >
                                                                                                                                                Close
                                                                                                                                              </button>
                                                                                                                                            </div>
                                                                                                                                          </div>
                                                                                                                                        </div>
                                                                                                                                      )}

                                                                                                                                      {/* ── VENDOR SIGN IN MODAL ── */}
                                                                                                                                      {authOpen && (
                                                                                                                                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
                                                                                                                                          <div className="w-full max-w-sm rounded-3xl bg-card p-6 shadow-2xl ring-1 ring-border">
                                                                                                                                            <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl">
                                                                                                                                              <div className="flex items-center justify-between pb-3">
                                                                                                                                                <h3 className="font-display text-base font-bold text-foreground">
                                                                                                                                                  <h3 className="font-display text-base font-black text-foreground">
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
                                                                                                                                                    className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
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
                                                                                                                                                    className="w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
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
