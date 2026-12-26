"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  Box,
  Check,
  ChevronRight,
  ClipboardCopy,
  DollarSign,
  ExternalLink,
  Film,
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
  createShopForOwner,
  getDashboardStats,
  getShopByOwnerId,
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
import { readFilmFile } from "@/lib/film-read";
import { getInsforgeClient, isInsforgeConfigured } from "@/lib/insforge";
import { describeFilm, isGenericDescription, type FilmOrientation, type FilmTone } from "@/lib/product-media";
import type { Order, OrderStatus, Product, Shop } from "@/lib/types";

type Tab = "overview" | "orders" | "products" | "customers" | "reports" | "settings";

export function DashboardClient({
  initialAuthMode = "signin",
}: {
  initialAuthMode?: "signin" | "signup";
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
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
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const onboardingActiveRef = useRef(false);
  const [onboardStep, setOnboardStep] = useState<1 | 2 | 3 | 4>(1);
  const [onboardShopName, setOnboardShopName] = useState("");
  const [onboardSlug, setOnboardSlug] = useState("");
  const [onboardPhone, setOnboardPhone] = useState("");
  const [onboardLocation, setOnboardLocation] = useState("");
  const [locating, setLocating] = useState(false);
  const [onboardTagline, setOnboardTagline] = useState("");
  const [onboardBusy, setOnboardBusy] = useState(false);
  const [createdShop, setCreatedShop] = useState<Shop | null>(null);
  const [firstMealName, setFirstMealName] = useState("");
  const [firstMealCategory, setFirstMealCategory] = useState("General");
  const [firstMealPrice, setFirstMealPrice] = useState("");
  const [firstMealStock, setFirstMealStock] = useState("10");
  const [firstMealImage, setFirstMealImage] = useState("");
  const [firstMealBusy, setFirstMealBusy] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">(initialAuthMode);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Product Form state
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("General");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("10");
  const [formImage, setFormImage] = useState("");
  const [formVideo, setFormVideo] = useState("");
  const [formVideoKey, setFormVideoKey] = useState("");
  const [formVideoBusy, setFormVideoBusy] = useState(false);
  const [formFilmNote, setFormFilmNote] = useState("");
  const [formDuration, setFormDuration] = useState<number | null>(null);
  const [formOrientation, setFormOrientation] = useState<FilmOrientation | "">("");
  const [formTone, setFormTone] = useState<FilmTone | "">("");
  const [formDesc, setFormDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Settings State
  const [settingsName, setSettingsName] = useState(shop.name);
  const [settingsTagline, setSettingsTagline] = useState(shop.tagline ?? "");
  const [settingsPhone, setSettingsPhone] = useState(shop.whatsappPhone);
  const [settingsDelivery, setSettingsDelivery] = useState(String(shop.deliveryFeeGhs ?? 0));
  const [settingsOpen, setSettingsOpen] = useState(shop.isOpen ?? true);
  const [autoSchedule, setAutoSchedule] = useState(false);
  const [openTime, setOpenTime] = useState("08:00");
  const [closeTime, setCloseTime] = useState("21:00");

  // Payout / Subaccount State
  const [payoutBank, setPayoutBank] = useState(shop.settlementBank ?? "MTN");
  const [payoutAccount, setPayoutAccount] = useState(shop.accountNumber ?? "");
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [banks, setBanks] = useState<Array<{ name: string; code: string }>>([
    { name: "MTN Mobile Money", code: "MTN" },
    { name: "Telecel Cash (Vodafone)", code: "VOD" },
    { name: "AirtelTigo Money", code: "ATL" },
    { name: "GCB Bank", code: "GCB" },
    { name: "Ecobank Ghana", code: "ECO" },
  ]);

  const [authResolved, setAuthResolved] = useState(false);
  const loadedShopRef = useRef<Shop | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      if (!isInsforgeConfigured()) {
        if (!silent) {
          setCurrentUser(null);
          currentUserIdRef.current = null;
        }
        setAuthResolved(true);
        setLoading(false);
        if (!silent) setRefreshing(false);
        return;
      }
      const insforge = getInsforgeClient();
      if (!insforge) {
        setAuthResolved(true);
        setLoading(false);
        if (!silent) setRefreshing(false);
        return;
      }

      // Use local cached session (auto-refreshed by Supabase) so transient network blips
      // never log the vendor out while they are actively working.
      const { data: sessionData, error: sessionErr } = await insforge.auth.getSession();
      if (sessionErr) {
        // Transient error during silent poll: keep existing session & UI intact
        if (!silent) {
          setAuthResolved(true);
          setLoading(false);
          setRefreshing(false);
        }
        return;
      }

      const sessionUser = sessionData?.session?.user ?? null;
      if (!sessionUser?.id) {
        setCurrentUser(null);
        currentUserIdRef.current = null;
        loadedShopRef.current = null;
        onboardingActiveRef.current = false;
        setNeedsOnboarding(false);
        setOrders([]);
        setProducts([]);
        setCustomers([]);
        setStats({ salesTodayGhs: 0, ordersToday: 0, pendingOrders: 0, totalCustomers: 0 });
        setAuthResolved(true);
        setLoading(false);
        if (!silent) setRefreshing(false);
        return;
      }

      currentUserIdRef.current = sessionUser.id;
      setCurrentUser({
        id: sessionUser.id,
        email: sessionUser.email,
      });
      setAuthResolved(true);

      let s: Shop | null = await getShopByOwnerId(sessionUser.id);
      if (!s) {
        // If we already have a loaded shop for this user and a background poll or
        // auth refresh timed out, keep the loaded shop instead of throwing the user
        // back into the onboarding wizard.
        if (loadedShopRef.current && loadedShopRef.current.ownerId === sessionUser.id) {
          s = loadedShopRef.current;
        } else {
          onboardingActiveRef.current = true;
          setNeedsOnboarding(true);
          setLoading(false);
          if (!silent) setRefreshing(false);
          return;
        }
      }

      loadedShopRef.current = s;
        if (!onboardingActiveRef.current) {
          setNeedsOnboarding(false);
        }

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

        // Only hydrate editable form fields on explicit/initial loads so 15s background polls
        // never wipe out what the vendor is typing in Settings or Payouts.
        if (!silent) {
          setSettingsName(s.name);
          setSettingsTagline(s.tagline ?? "");
          setSettingsPhone(s.whatsappPhone);
          setSettingsDelivery(String(s.deliveryFeeGhs ?? 0));
          setSettingsOpen(s.isOpen ?? true);
          if (s.settlementBank) setPayoutBank(s.settlementBank);
          if (s.accountNumber) setPayoutAccount(s.accountNumber);
        }
      } catch (err) {
        console.warn("Dashboard refresh error:", err);
      } finally {
        setLoading(false);
        if (!silent) setRefreshing(false);
      }
    }, []);

  useEffect(() => {
    // Surface any OAuth redirect error cleanly
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errDesc = params.get("error_description");
      if (errDesc) {
        queueMicrotask(() => setAuthError(errDesc.replace(/\+/g, " ")));
      }
    }

    // Load live Paystack Ghana banks & MoMo networks
    fetch("/api/paystack/subaccount")
      .then((r) => r.json())
      .then((json: { banks?: Array<{ name: string; code: string }> }) => {
        if (Array.isArray(json.banks) && json.banks.length > 0) {
          setBanks(json.banks);
        }
      })
      .catch(() => { });

    void refresh();

    pollRef.current = setInterval(() => {
      if (!onboardingActiveRef.current && currentUserIdRef.current) {
        void refresh(true);
      }
    }, 15_000);

    let subscription: { unsubscribe: () => void } | null = null;

    if (isInsforgeConfigured()) {
      const insforge = getInsforgeClient();
      if (insforge) {
        const { data: authListener } = insforge.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_OUT") {
            currentUserIdRef.current = null;
            loadedShopRef.current = null;
            onboardingActiveRef.current = false;
            setCurrentUser(null);
            setNeedsOnboarding(false);
            setAuthResolved(true);
            return;
          }
          if (event === "SIGNED_IN" && session?.user) {
            const changed = currentUserIdRef.current !== session.user.id;
            currentUserIdRef.current = session.user.id;
            setCurrentUser({
              id: session.user.id,
              email: session.user.email,
            });
            setAuthResolved(true);
            if (changed) {
              void refresh();
            }
          }
        });
        subscription = authListener.subscription;
      }
    }

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      subscription?.unsubscribe();
    };
  }, [refresh]);

  // Load & apply Shop Hours Auto Open/Close schedule
  useEffect(() => {
    if (typeof window === "undefined" || !shop.id) return;
    try {
      const saved = localStorage.getItem(`tosharp_hours_${shop.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          autoSchedule?: boolean;
          openTime?: string;
          closeTime?: string;
        };
        if (typeof parsed.autoSchedule === "boolean") setAutoSchedule(parsed.autoSchedule);
        if (parsed.openTime) setOpenTime(parsed.openTime);
        if (parsed.closeTime) setCloseTime(parsed.closeTime);
      }
    } catch {
      // ignore storage errors
    }
  }, [shop.id]);

  useEffect(() => {
    if (typeof window === "undefined" || !shop.id) return;
    try {
      localStorage.setItem(
        `tosharp_hours_${shop.id}`,
        JSON.stringify({ autoSchedule, openTime, closeTime }),
      );
    } catch {
      // ignore storage errors
    }

    if (!autoSchedule) return;

    const checkSchedule = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const shouldBeOpen =
        openTime <= closeTime
          ? hhmm >= openTime && hhmm < closeTime
          : hhmm >= openTime || hhmm < closeTime;
      setSettingsOpen(shouldBeOpen);
    };

    checkSchedule();
    const timer = setInterval(checkSchedule, 60_000);
    return () => clearInterval(timer);
  }, [autoSchedule, openTime, closeTime, shop.id]);

  useEffect(() => {
    if (!authResolved || loading) return;
    if (!currentUser && pathname === "/dashboard") {
      router.replace("/signin");
      return;
    }
    if (
      currentUser &&
      !needsOnboarding &&
      !onboardingActiveRef.current &&
      (pathname === "/signin" || pathname === "/signup")
    ) {
      router.replace("/dashboard");
    }
  }, [authResolved, loading, currentUser, needsOnboarding, pathname, router]);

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
    setLoading(true);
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
    setFormStock(String(product.stockCount ?? 10));
    setFormImage(product.imageUrl);
    setFormVideo(product.videoUrl ?? "");
    setFormVideoKey(product.videoKey ?? "");
    setFormFilmNote("");
    setFormDuration(product.videoDurationSec ?? null);
    setFormOrientation(product.videoOrientation ?? "");
    setFormTone(product.videoTone ?? "");
    setFormDesc(product.description);
    setProductFormOpen(true);
    setTab("products");
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(formPrice);
    const stock = Math.max(0, Math.floor(Number(formStock) || 0));
    if (!formName.trim() || Number.isNaN(price) || price < 0) {
      toast("Enter a valid name and price");
      return;
    }
    const product: Product = {
      id: editingId ?? crypto.randomUUID(),
      shopId: shop.id,
      name: formName.trim(),
      category: formCategory,
      description: formDesc.trim() || "Available for order",
      priceGhs: price,
      imageUrl:
        formImage.trim() ||
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
      videoUrl: formVideo.trim() || undefined,
      videoKey: formVideoKey.trim() || undefined,
      videoDurationSec: formVideo.trim() ? formDuration ?? undefined : undefined,
      videoOrientation: formVideo.trim() && formOrientation ? formOrientation : undefined,
      videoTone: formVideo.trim() && formTone ? formTone : undefined,
      inStock: stock > 0,
      stockCount: stock,
    };
    try {
      await upsertProduct(product);
      setEditingId(null);
      setFormName("");
      setFormPrice("");
      setFormStock("10");
      setFormImage("");
      setFormVideo("");
      setFormVideoKey("");
      setFormFilmNote("");
      setFormDuration(null);
      setFormOrientation("");
      setFormTone("");
      setFormDesc("");
      setProductFormOpen(false);
      toast(editingId ? "Product updated" : "Product added");
      await refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save product");
    }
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

  async function savePayoutAccount(e: React.FormEvent, targetShop?: Shop): Promise<boolean> {
    e.preventDefault();
    const s = targetShop ?? shop;
    if (!payoutAccount.trim()) {
      toast("Enter your MoMo number or bank account number");
      return false;
    }
    setPayoutBusy(true);
    try {
      const insforge = getInsforgeClient();
      const sessionRes = insforge ? await insforge.auth.getSession().catch(() => null) : null;
      const accessToken = sessionRes?.data?.session?.access_token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
      const res = await fetch("/api/paystack/subaccount", {
        method: "POST",
        headers,
        body: JSON.stringify({
          shopId: s.id,
          businessName: s.name,
          settlementBank: payoutBank,
          accountNumber: payoutAccount.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast(json.error || "Could not link payout account");
        return false;
      } else {
        toast("Payout account linked! Paystack will settle directly to you.");
        await refresh();
        return true;
      }
    } catch {
      toast("Network error linking payout account");
      return false;
    } finally {
      setPayoutBusy(false);
    }
  }

  async function handleGoogleAuth() {
    const insforge = getInsforgeClient();
    if (!insforge) return;
    setAuthError(null);
    const { error } = await insforge.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) {
      setAuthError(error.message);
    }
  }

  async function handleVideoFileUpload(file: File) {
    if (!file.type.startsWith("video/")) {
      toast("Choose an MP4, WebM, or MOV video");
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      toast("Keep the video under 30MB");
      return;
    }
    setFormVideoBusy(true);
    try {
      const facts = await readFilmFile(file).catch(() => null);
      if (facts) {
        if (!formImage.trim()) setFormImage(facts.posterDataUrl);
        const line = describeFilm(facts, formName.trim() || "This product", formCategory);
        setFormFilmNote(line);
        setFormDuration(facts.durationSec);
        setFormOrientation(facts.orientation);
        setFormTone(facts.tone);
        if (isGenericDescription(formDesc)) setFormDesc(line);
      }
      const insforge = getInsforgeClient();
      const sessionRes = insforge ? await insforge.auth.getSession().catch(() => null) : null;
      const accessToken = sessionRes?.data?.session?.access_token;
      if (!accessToken) {
        toast("Sign in before uploading a video");
        return;
      }
      const body = new FormData();
      body.set("file", file);
      body.set("shopId", shop.id);
      const res = await fetch("/api/media/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body,
      });
      const json = (await res.json()) as { url?: string; key?: string; error?: string };
      if (!res.ok || !json.url || !json.key) {
        toast(json.error || "Could not upload the video");
        return;
      }
      setFormVideo(json.url);
      setFormVideoKey(json.key);
      toast("Video ready. It will play in Shorts.");
    } catch {
      toast("Could not read that video");
    } finally {
      setFormVideoBusy(false);
    }
  }

  function handleImageFileUpload(file: File, onDone: (dataUrl: string) => void) {
    if (!file.type.startsWith("image/")) {
      toast("Please select an image file");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        const fallbackDataUrl = canvas.toDataURL("image/jpeg", 0.82);

        canvas.toBlob(
          async (blob) => {
            if (!blob) {
              onDone(fallbackDataUrl);
              toast("Image ready!");
              return;
            }
            try {
              const fd = new FormData();
              fd.append("file", blob, `product-${Date.now()}.jpg`);
              const res = await fetch("/api/upload/product-image", {
                method: "POST",
                body: fd,
              });
              const json = (await res.json()) as { url?: string };
              if (res.ok && json.url) {
                onDone(json.url);
                toast("Image uploaded to storage!");
                return;
              }
            } catch {
              // Fall back to resized data URL if storage upload is unavailable
            }
            onDone(fallbackDataUrl);
            toast("Image uploaded!");
          },
          "image/jpeg",
          0.82,
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleDetectLocation() {
    if (!navigator.geolocation) {
      toast("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          );
          const data = await res.json();
          const area =
            data?.address?.suburb ||
            data?.address?.city ||
            data?.address?.town ||
            data?.address?.state ||
            `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          setOnboardLocation(area);
          toast(`Location detected: ${area}`);
        } catch {
          setOnboardLocation(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        } finally {
          setLocating(false);
        }
      },
      () => {
        toast("Could not access location. Please type your area.");
        setLocating(false);
      },
    );
  }

  async function handleCreateFirstMeal(e: React.FormEvent) {
    e.preventDefault();
    const activeShop = createdShop ?? shop;
    const price = Number(firstMealPrice);
    if (!firstMealName.trim() || Number.isNaN(price) || price <= 0) {
      toast("Enter a valid product name and price");
      return;
    }
    setFirstMealBusy(true);
    const stock = Math.max(0, Math.floor(Number(firstMealStock) || 0));
    try {
      await upsertProduct({
        id: crypto.randomUUID(),
        shopId: activeShop.id,
        name: firstMealName.trim(),
        category: firstMealCategory,
        description: "Available for order",
        priceGhs: price,
        imageUrl:
          firstMealImage.trim() ||
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
        inStock: stock > 0,
        stockCount: stock,
      });
      toast("First product added!");
      setOnboardStep(4);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add product");
    } finally {
      setFirstMealBusy(false);
    }
  }

  async function handleCreateShopOnboarding(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || !onboardShopName.trim() || !onboardPhone.trim()) {
      toast("Please enter your shop name and WhatsApp number");
      return;
    }
    setOnboardBusy(true);
    try {
      const slug =
        onboardSlug.trim() ||
        onboardShopName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
      const newShop = await createShopForOwner(currentUser.id, {
        name: onboardShopName,
        slug,
        whatsappPhone: onboardPhone,
        tagline: onboardTagline || (onboardLocation ? `Delivering from ${onboardLocation}` : undefined),
      });
      if (newShop) {
        setCreatedShop(newShop);
        setShop(newShop);
        setOnboardStep(2);
        toast("Shop created! Now link your payout account.");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create shop");
    } finally {
      setOnboardBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-primary" />
        Loading Buy Sharp vendor console…
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-[#111111] shadow-md ring-1 ring-black/10">
              <Image src="/images/buy-sharp-logo.jpg" alt="Buy Sharp Logo" width={44} height={44} className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">
                {authMode === "signup" ? "Sign Up for Buy Sharp" : "Buy Sharp Console"}
              </h1>
              <p className="text-xs text-muted">Launch your WhatsApp & MoMo storefront in 2 minutes</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-white py-2.5 text-sm font-bold text-foreground shadow-sm transition hover:bg-slate-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[11px] font-semibold uppercase text-muted">or with email</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleAuth} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-muted">Email Address</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@yourbusiness.com"
                className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {authError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-50"
            >
              {authBusy
                ? "Please wait…"
                : authMode === "signin"
                  ? "Sign In to Dashboard"
                  : "Create Vendor Account"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-muted">
            {authMode === "signin" ? "New to Buy Sharp?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "signin" ? "signup" : "signin");
                setAuthError(null);
              }}
              className="font-bold text-primary hover:underline"
            >
              {authMode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  if (needsOnboarding && currentUser) {
    const activeShop = createdShop ?? shop;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#111111] ring-1 ring-black/10">
                <Image src="/images/buy-sharp-logo.jpg" alt="Buy Sharp Logo" width={40} height={40} className="h-full w-full object-cover" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-foreground">Welcome to Buy Sharp</h1>
                <p className="text-xs text-muted">Step {onboardStep} of 4 · Launch your storefront</p>
              </div>
            </div>
            <button onClick={handleSignOut} className="text-xs font-semibold text-muted hover:text-foreground">
              Sign Out
            </button>
          </div>

          {/* Progress bar */}
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1.5 rounded-full transition ${onboardStep >= step ? "bg-primary" : "bg-border"
                  }`}
              />
            ))}
          </div>

          {onboardStep === 1 && (
            <form onSubmit={handleCreateShopOnboarding} className="mt-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">1. Name your business</h2>
                <p className="text-xs text-muted">Customers will order from your custom link</p>
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Business / Kitchen Name</label>
                <input
                  required
                  value={onboardShopName}
                  onChange={(e) => {
                    setOnboardShopName(e.target.value);
                    setOnboardSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, ""),
                    );
                  }}
                  placeholder="e.g. Kwame's Grill"
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Your Storefront Link</label>
                <div className="mt-1 flex items-center rounded-xl border border-border bg-background px-3 py-2 text-xs text-muted">
                  <span>/shop/</span>
                  <input
                    value={onboardSlug}
                    onChange={(e) => setOnboardSlug(e.target.value)}
                    placeholder="kwames-grill"
                    className="ml-1 flex-1 bg-transparent font-semibold text-foreground outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted">WhatsApp Number (for order alerts)</label>
                <input
                  required
                  value={onboardPhone}
                  onChange={(e) => setOnboardPhone(e.target.value)}
                  placeholder="0244123456"
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Business Location</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={onboardLocation}
                    onChange={(e) => setOnboardLocation(e.target.value)}
                    placeholder="e.g. East Legon, Accra"
                    className="flex-1 rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={locating}
                    className="shrink-0 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-primary hover:bg-slate-50 disabled:opacity-50"
                  >
                    {locating ? "Locating…" : "📍 Auto-Detect"}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Tagline (optional)</label>
                <input
                  value={onboardTagline}
                  onChange={(e) => setOnboardTagline(e.target.value)}
                  placeholder="Fresh Ghanaian meals, made with love"
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <button
                type="submit"
                disabled={onboardBusy}
                className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-sm hover:bg-primary-dark disabled:opacity-50"
              >
                {onboardBusy ? "Creating Shop…" : "Continue →"}
              </button>
            </form>
          )}

          {onboardStep === 2 && (
            <div className="mt-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">2. Connect your Payout Account</h2>
                <p className="text-xs text-muted">Paystack will settle customer payments directly to you</p>
              </div>
              <form
                onSubmit={async (e) => {
                  const ok = await savePayoutAccount(e, activeShop);
                  if (ok) setOnboardStep(3);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="text-xs font-bold text-muted">Mobile Money / Bank</label>
                  <select
                    value={payoutBank}
                    onChange={(e) => setPayoutBank(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  >
                    {banks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted">MoMo Number or Account Number</label>
                  <input
                    required
                    value={payoutAccount}
                    onChange={(e) => setPayoutAccount(e.target.value)}
                    placeholder="0244123456"
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={payoutBusy}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-sm hover:bg-primary-dark disabled:opacity-50"
                >
                  {payoutBusy ? "Linking…" : "Link Payout Account & Continue →"}
                </button>
              </form>
            </div>
          )}

          {onboardStep === 3 && (
            <form onSubmit={handleCreateFirstMeal} className="mt-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">3. Add your first product</h2>
                <p className="text-xs text-muted">Add at least 1 item so customers can start ordering immediately</p>
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Product Name</label>
                <input
                  required
                  value={firstMealName}
                  onChange={(e) => setFirstMealName(e.target.value)}
                  placeholder="e.g. Jollof & Grilled Chicken"
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-muted">Category</label>
                  <select
                    value={firstMealCategory}
                    onChange={(e) => setFirstMealCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option>General</option>
                    <option>Electronics</option>
                    <option>Fashion</option>
                    <option>Stationery</option>
                    <option>Groceries</option>
                    <option>Beauty</option>
                    <option>Food & Drinks</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted">Price (GHS)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={firstMealPrice}
                    onChange={(e) => setFirstMealPrice(e.target.value)}
                    placeholder="55.00"
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted">In Stock</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={firstMealStock}
                    onChange={(e) => setFirstMealStock(e.target.value)}
                    placeholder="10"
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted">Product Photo (Upload or Paste Link)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={firstMealImage}
                    onChange={(e) => setFirstMealImage(e.target.value)}
                    placeholder="Paste image URL or upload →"
                    className="flex-1 rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                  <label className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-primary hover:bg-slate-50">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFileUpload(file, setFirstMealImage);
                      }}
                    />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                disabled={firstMealBusy}
                className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-sm hover:bg-primary-dark disabled:opacity-50"
              >
                {firstMealBusy ? "Saving Product…" : "Save Product & Go Live →"}
              </button>
            </form>
          )}

          {onboardStep === 4 && (
            <div className="mt-6 space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF1E8] text-[#FF5C00]">
                <Check className="h-7 w-7" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">Your shop is live!</h2>
                <p className="mt-1 text-xs text-muted">
                  Share your link on WhatsApp Status & Instagram so customers can order.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3 text-xs font-mono font-semibold text-primary">
                {`${appBaseUrl()}/shop/${activeShop.slug}`}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`${appBaseUrl()}/shop/${activeShop.slug}`);
                    toast("Shop link copied!");
                  }}
                  className="flex-1 rounded-xl border border-border py-3 text-xs font-bold text-foreground hover:bg-slate-50"
                >
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loadedShopRef.current = activeShop;
                    setShop(activeShop);
                    onboardingActiveRef.current = false;
                    setNeedsOnboarding(false);
                    if (pathname !== "/dashboard") {
                      router.replace("/dashboard");
                    } else {
                      void refresh();
                    }
                  }}
                  className="flex-1 rounded-xl bg-primary py-3 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                >
                  Open Dashboard →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background font-sans text-foreground">
      {/* ── Desktop Left Sidebar (Collapsible) ── */}
      <aside
        className={`hidden h-dvh shrink-0 flex-col justify-between overflow-y-auto border-r border-white/10 bg-sidebar-bg text-white transition-all duration-300 lg:flex scrollbar-none ${sidebarCollapsed ? "w-20 p-3" : "w-64 p-5"
          }`}
      >
        <div className="space-y-6">
          {/* Brand header with Toggle Button */}
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#111111] ring-1 ring-white/20">
                  <Image src="/images/buy-sharp-logo.jpg" alt="Buy Sharp Logo" width={40} height={40} className="h-full w-full object-cover" />
                </div>
                <div className="overflow-hidden">
                  <p className="font-display text-lg font-bold tracking-tight text-white">Buy Sharp</p>
                  <p className="text-[11px] font-medium text-[#FF5C00]">Commerce OS · GHS</p>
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
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#111111] ring-1 ring-white/20">
                <Image src="/images/buy-sharp-logo.jpg" alt="Buy Sharp Logo" width={40} height={40} className="h-full w-full object-cover" />
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="space-y-1">
            <button
              onClick={() => setTab("overview")}
              title="Overview"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "px-3.5"
                } ${tab === "overview" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                }`}
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Overview</span>}
            </button>
            <button
              onClick={() => setTab("orders")}
              title="Orders"
              className={`flex w-full items-center rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "justify-between px-3.5"
                } ${tab === "orders" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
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
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "px-3.5"
                } ${tab === "products" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                }`}
            >
              <Box className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Products</span>}
            </button>
            <button
              onClick={() => setTab("customers")}
              title="Customers"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "px-3.5"
                } ${tab === "customers" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                }`}
            >
              <Users className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Customers</span>}
            </button>
            <button
              onClick={() => setTab("reports")}
              title="Reports"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "px-3.5"
                } ${tab === "reports" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                }`}
            >
              <TrendingUp className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>Reports</span>}
            </button>
            <button
              onClick={() => setTab("settings")}
              title="Settings"
              className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-0" : "px-3.5"
                } ${tab === "settings" ? "bg-sidebar-active text-white shadow-inner" : "text-neutral-400 hover:bg-white/5 hover:text-white"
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
            <div className="rounded-2xl bg-gradient-to-br from-[#FF5C00]/25 to-white/5 p-3.5 ring-1 ring-white/10">
              <div className="flex items-center gap-2 text-[#FF7A2F]">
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
                  <p className="text-[10px] text-[#FF7A2F]">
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
                  className="text-xs font-bold text-[#FF7A2F] hover:text-white"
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
          <div className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col justify-between overflow-y-auto bg-[#111111] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-white shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#111111] ring-1 ring-white/20">
                    <Image src="/images/buy-sharp-logo.jpg" alt="Buy Sharp Logo" width={40} height={40} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold tracking-tight text-white">Buy Sharp</p>
                    <p className="text-[11px] font-medium text-[#FF5C00]">Commerce OS · GHS</p>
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
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === item.id ? "bg-[#222226] text-white" : "text-neutral-400 hover:bg-white/5"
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
                  <p className="text-[10px] text-[#FF7A2F]">{currentUser ? "Verified" : "Demo"}</p>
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
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-6">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur sm:px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition hover:bg-slate-100 active:scale-95"
            >
              <Menu className="h-5 w-5 text-foreground" />
            </button>

            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/20 sm:h-10 sm:w-10">
              <Image src={shop.logoUrl} alt={shop.name} fill className="object-cover" sizes="40px" />
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <h1 className="truncate font-display text-sm font-bold text-foreground sm:text-base lg:text-lg">
                  {shop.name}
                </h1>
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FFF1E8] text-[10px] font-bold text-[#FF5C00]">
                  ✓
                </span>
              </div>
              <p className="hidden truncate text-xs text-muted md:block">{shop.tagline}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${shop.isOpen
                ? "bg-[#FFF1E8] text-[#FF5C00] ring-1 ring-[#FF5C00]/25"
                : "bg-slate-100 text-slate-600"
                }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${shop.isOpen ? "bg-[#FF5C00] animate-pulse" : "bg-slate-400"}`} />
              {shop.isOpen ? "Online" : "Closed"}
            </span>

            <button
              onClick={() => void refresh()}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            </button>

            <button
              onClick={copyShopLink}
              aria-label="Copy shop link"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground transition hover:bg-slate-50 sm:px-3"
            >
              <Link2 className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Copy Link</span>
            </button>

            <Link
              href={`/shop/${shop.slug}`}
              target="_blank"
              aria-label="View Shop"
              className="flex h-9 items-center gap-1 rounded-xl bg-[#FF5C00] px-2.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#E04E00] sm:px-3"
            >
              <span className="hidden sm:inline">View Shop</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Dynamic Tab Body */}
        <main className="flex-1 px-4 py-6 lg:px-8">
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Stat Cards 4-grid */}
              <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:gap-4 xl:grid-cols-4">
                {/* 1. Today's Sales */}
                <div className="min-w-0 rounded-2xl border border-border bg-card p-3.5 shadow-sm sm:p-4">
                  <div className="flex items-center justify-between gap-2 text-[#FF5C00]">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
                      Today&apos;s Sales
                    </span>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E8]">
                      <DollarSign className="h-4 w-4 text-[#FF5C00]" />
                    </div>
                  </div>
                  <p className="mt-2 truncate font-display text-lg font-black tabular-nums text-foreground sm:text-2xl">
                    {formatGhs(stats.salesTodayGhs)}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#FF5C00]">↑ 12% vs yesterday</p>
                </div>

                {/* 2. Total Orders */}
                <div className="min-w-0 rounded-2xl border border-border bg-card p-3.5 shadow-sm sm:p-4">
                  <div className="flex items-center justify-between gap-2 text-blue-600">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
                      Total Orders
                    </span>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                      <ShoppingBag className="h-4 w-4 text-blue-600" />
                    </div>
                  </div>
                  <p className="mt-2 truncate font-display text-lg font-black tabular-nums text-foreground sm:text-2xl">{stats.ordersToday}</p>
                  <p className="mt-1 text-xs font-semibold text-blue-600">↑ 8% vs yesterday</p>
                </div>

                {/* 3. Pending Orders */}
                <div className="min-w-0 rounded-2xl border border-border bg-card p-3.5 shadow-sm sm:p-4">
                  <div className="flex items-center justify-between gap-2 text-amber-600">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
                      Pending Orders
                    </span>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                      <Package className="h-4 w-4 text-amber-600" />
                    </div>
                  </div>
                  <p className="mt-2 truncate font-display text-lg font-black tabular-nums text-foreground sm:text-2xl">{stats.pendingOrders}</p>
                  <p className="mt-1 text-xs font-semibold text-amber-600">Needs attention</p>
                </div>

                {/* 4. Total Customers */}
                <div className="min-w-0 rounded-2xl border border-border bg-card p-3.5 shadow-sm sm:p-4">
                  <div className="flex items-center justify-between gap-2 text-purple-600">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
                      Customers
                    </span>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-50">
                      <Users className="h-4 w-4 text-purple-600" />
                    </div>
                  </div>
                  <p className="mt-2 truncate font-display text-lg font-black tabular-nums text-foreground sm:text-2xl">{stats.totalCustomers}</p>
                  <p className="mt-1 text-xs font-semibold text-purple-600">Unique Ghanaian buyers</p>
                </div>
              </div>

              {/* Two columns: Live Orders & Quick stock */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Live orders preview (2-cols) */}
                <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5 xl:col-span-2">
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
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${order.paymentStatus === "paid"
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
                                  className="rounded-xl border border-[#FF5C00]/40 bg-[#FFF1E8] px-2.5 py-1 text-[11px] font-bold text-[#FF5C00] hover:bg-[#FF5C00] hover:text-white"
                                  title="Mark as paid after the Mobile Money shows on your phone"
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
                                className="rounded-xl border border-[#FF5C00] bg-[#FFF1E8] px-3 py-1.5 text-xs font-bold text-[#FF5C00] hover:bg-[#FF5C00] hover:text-white"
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
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.inStock ? "bg-[#FFF1E8] text-[#FF5C00]" : "bg-rose-100 text-rose-800"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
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
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${order.paymentStatus === "paid"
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
                              className="flex items-center justify-center rounded-xl border border-[#FF5C00]/40 bg-[#FFF1E8] px-3 py-2 text-xs font-bold text-[#FF5C00] hover:bg-[#FF5C00] hover:text-white"
                              title="Mark as paid after the Mobile Money shows on your phone"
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
                              className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#FF5C00] bg-[#FFF1E8] py-2 text-xs font-bold text-[#FF5C00] hover:bg-[#FF5C00] hover:text-white"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">Products & Stock</h2>
                  <p className="text-xs text-muted">Upload product photos from your gallery or camera.</p>
                </div>
                <button
                  onClick={() => setProductFormOpen(!productFormOpen)}
                  className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add product
                </button>
              </div>

              {/* Add/Edit Product Modal/Accordion */}
              {productFormOpen && (
                <form
                  onSubmit={saveProduct}
                  className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <h3 className="text-sm font-bold">{editingId ? "Edit product" : "Add a product"}</h3>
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
                      <option>General</option>
                      <option>Electronics</option>
                      <option>Fashion</option>
                      <option>Stationery</option>
                      <option>Groceries</option>
                      <option>Beauty</option>
                      <option>Food & Drinks</option>
                    </select>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="Price in GHS (e.g. 55)"
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    />
                    <input
                      required
                      type="number"
                      min="0"
                      value={formStock}
                      onChange={(e) => setFormStock(e.target.value)}
                      placeholder="Qty in stock (e.g. 2)"
                      className="rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex gap-2">
                      <input
                        value={formImage}
                        onChange={(e) => setFormImage(e.target.value)}
                        placeholder="Image URL or upload →"
                        className="flex-1 rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                      />
                      <label className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-primary hover:bg-slate-50">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageFileUpload(file, setFormImage);
                          }}
                        />
                      </label>
                    </div>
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
                      <Image src={p.imageUrl || "/shop-logo.svg"} alt={p.name} fill className="object-cover" sizes="64px" />
                      {p.videoUrl ? (
                        <span className="absolute bottom-1 left-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                          Film
                        </span>
                      ) : null}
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
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.inStock ? "bg-[#FFF1E8] text-[#FF5C00]" : "bg-rose-100 text-rose-800"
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
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF1E8] font-bold text-[#FF5C00]">
                          {c.name.charAt(0) || "C"}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">{c.name}</p>
                          <a href={`tel:${c.phone}`} className="text-xs text-primary font-semibold">
                            {c.phone}
                          </a>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="inline-block rounded-full bg-[#FFF1E8] px-2.5 py-0.5 text-xs font-bold text-[#FF5C00]">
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
                          className="w-full rounded-t-lg bg-[#FF5C00] hover:bg-[#E04E00] transition"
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
                      <div className="h-full bg-[#FF5C00]" style={{ width: "85%" }} />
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
                    className={`rounded-full px-3 py-1 text-xs font-bold ${settingsOpen ? "bg-[#FFF1E8] text-[#FF5C00]" : "bg-slate-200 text-slate-700"
                      }`}
                  >
                    {settingsOpen ? "Open" : "Closed"}
                  </button>
                </div>

                <div className="space-y-2 rounded-xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Auto Open / Close Hours</span>
                    <button
                      type="button"
                      onClick={() => setAutoSchedule(!autoSchedule)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${autoSchedule ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
                    >
                      {autoSchedule ? "On" : "Off"}
                    </button>
                  </div>
                  {autoSchedule && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[11px] font-semibold text-muted">Opens</label>
                        <input
                          type="time"
                          value={openTime}
                          onChange={(e) => setOpenTime(e.target.value)}
                          className="mt-0.5 w-full rounded-lg border border-border px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-muted">Closes</label>
                        <input
                          type="time"
                          value={closeTime}
                          onChange={(e) => setCloseTime(e.target.value)}
                          className="mt-0.5 w-full rounded-lg border border-border px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#FF5C00] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#E04E00]"
                >
                  Save Settings
                </button>
              </form>

              {/* Payouts & Paystack Subaccount */}
              <form onSubmit={savePayoutAccount} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-foreground">Payout Account (Direct Settlement)</h3>
                    <p className="text-xs text-muted">Connect your MoMo or Bank Account so Paystack pays you directly</p>
                  </div>
                  {shop.paystackSubaccountCode && (
                    <span className="rounded-full bg-[#FFF1E8] px-2.5 py-1 text-[10px] font-bold text-[#FF5C00]">
                      ✓ Linked
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-muted">Network / Bank</label>
                  <select
                    value={payoutBank}
                    onChange={(e) => setPayoutBank(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  >
                    {banks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted">MoMo Number or Account Number</label>
                  <input
                    value={payoutAccount}
                    onChange={(e) => setPayoutAccount(e.target.value)}
                    placeholder="e.g. 0244123456"
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={payoutBusy}
                  className="w-full rounded-xl border border-[#FF5C00] bg-[#FFF1E8] py-2.5 text-xs font-bold text-[#FF5C00] transition hover:bg-[#FF5C00] hover:text-white disabled:opacity-50"
                >
                  {payoutBusy ? "Linking with Paystack…" : shop.paystackSubaccountCode ? "Update Payout Account" : "Link Payout Account"}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* ── Mobile Bottom Navigation Bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-start justify-around border-t border-border bg-card px-2 pb-[env(safe-area-inset-bottom)] pt-2.5 shadow-lg lg:hidden">
        <button
          onClick={() => setTab("overview")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "overview" ? "text-primary" : "text-muted"
            }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          Home
        </button>
        <button
          onClick={() => setTab("orders")}
          className={`relative flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "orders" ? "text-primary" : "text-muted"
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
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "products" ? "text-primary" : "text-muted"
            }`}
        >
          <Box className="h-5 w-5" />
          Products
        </button>
        <button
          onClick={() => setTab("settings")}
          className={`flex flex-col items-center gap-1 text-[11px] font-bold ${tab === "settings" ? "text-primary" : "text-muted"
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
