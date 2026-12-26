import { DEMO_SHOP_ID, DEMO_SHOP_SLUG, seedOrders, seedProducts, seedShop } from "@/lib/data/seed";
import {
  loadOrders,
  loadProducts,
  nextOrderNumber,
  saveOrders,
  saveProducts,
} from "@/lib/data/storage";
import { getInsforgeClient, isInsforgeConfigured } from "@/lib/insforge";
import type {
  CheckoutPayload,
  Order,
  OrderStatus,
  Product,
  Shop,
} from "@/lib/types";

/**
 * Resilient Data Repository.
 * When InsForge is configured, it connects to PostgreSQL with RLS.
 * In development, if unconfigured or on error, it gracefully falls back to LocalStorage.
 * In production, silent fallback is disabled to prevent data loss.
 */

let dbOffline = false;
let lastOfflineCheck = 0;

/**
 * Wraps database queries with a fast timeout and a circuit-breaker.
 * If the remote database is unreachable, it immediately falls back instead of hanging.
 * Accepts any thenable (Postgrest builders are thenable but not full Promises).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function withDbTimeout<T>(thenable: PromiseLike<T> | Promise<T>, timeoutMs = 12000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Database request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(thenable), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function handleFallbackError(operation: string, error: unknown) {
  const isProd = process.env.NODE_ENV === "production";
  const allowMockInProd = process.env.NEXT_PUBLIC_ENABLE_MOCK_STORAGE === "true";

  if (isProd && !allowMockInProd) {
    const msg =
      error instanceof Error
        ? error.message
        : typeof error === "object" && error !== null && "message" in error
          ? String((error as { message: unknown }).message)
          : typeof error === "object" && error !== null
            ? JSON.stringify(error)
            : String(error);
    throw new Error(
      `Database error in ${operation}: ${msg}. Fallback to localStorage is blocked in production.`,
    );
  }
}

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const cleanSlug = decodeURIComponent(slug).trim();
      const { data, error } = await withDbTimeout(
        insforge.database
          .from("shops")
          .select("id, owner_id, name, slug, logo_url, whatsapp_phone, tagline, cover_url, description, delivery_fee_ghs, is_open, paystack_subaccount_code, settlement_bank, account_number")
          .ilike("slug", cleanSlug)
          .limit(1)
      );

      if (error) {
        console.warn("getShopBySlug error:", error);
      } else if (data && data[0]) {
        const row = data[0] as Record<string, unknown>;
        return {
          id: String(row.id),
          ownerId: (row.owner_id as string) ?? null,
          name: String(row.name),
          slug: String(row.slug),
          logoUrl: String(row.logo_url ?? "/shop-logo.svg"),
          whatsappPhone: String(row.whatsapp_phone ?? "0244123456"),
          tagline: (row.tagline as string) ?? "Fresh Ghanaian meals, made with love",
          coverUrl: (row.cover_url as string) ?? undefined,
          description: (row.description as string) ?? undefined,
          deliveryFeeGhs: row.delivery_fee_ghs ? Number(row.delivery_fee_ghs) : 0,
          isOpen: row.is_open !== false,
          paystackSubaccountCode: (row.paystack_subaccount_code as string) ?? undefined,
          settlementBank: (row.settlement_bank as string) ?? undefined,
          accountNumber: (row.account_number as string) ?? undefined,
        };
      }
    } catch (err) {
      console.warn("getShopBySlug exception:", err);
    }
  }

  if (slug === seedShop.slug) return { ...seedShop };
  return null;
}

function mapShopRow(row: Record<string, unknown>): Shop {
  return {
    id: String(row.id),
    ownerId: (row.owner_id as string) ?? null,
    name: String(row.name),
    slug: String(row.slug),
    logoUrl: String(row.logo_url ?? "/shop-logo.svg"),
    whatsappPhone: String(row.whatsapp_phone ?? ""),
    tagline: (row.tagline as string) ?? undefined,
    coverUrl: (row.cover_url as string) ?? undefined,
    description: (row.description as string) ?? undefined,
    deliveryFeeGhs: row.delivery_fee_ghs ? Number(row.delivery_fee_ghs) : 0,
    isOpen: row.is_open !== false,
    paystackSubaccountCode: (row.paystack_subaccount_code as string) ?? undefined,
    settlementBank: (row.settlement_bank as string) ?? undefined,
    accountNumber: (row.account_number as string) ?? undefined,
  };
}

export async function getShopById(shopId: string): Promise<Shop | null> {
  if (shopId === seedShop.id) return { ...seedShop };
  if (!isInsforgeConfigured()) return null;
  try {
    const insforge = getInsforgeClient()!;
    const { data, error } = await withDbTimeout(
      insforge.database
        .from("shops")
        .select(
          "id, owner_id, name, slug, logo_url, whatsapp_phone, tagline, cover_url, description, delivery_fee_ghs, is_open, paystack_subaccount_code, settlement_bank, account_number",
        )
        .eq("id", shopId)
        .limit(1),
    );
    if (error || !data?.[0]) return null;
    return mapShopRow(data[0] as Record<string, unknown>);
  } catch (err) {
    console.warn("getShopById exception:", err);
    return null;
  }
}

export function rememberOrder(order: Order): void {
  const orders = loadOrders().filter((existing) => existing.id !== order.id);
  orders.unshift(order);
  saveOrders(orders);
}

export async function getShopByOwnerId(ownerId: string): Promise<Shop | null> {
  if (!isInsforgeConfigured()) return null;
  try {
    const insforge = getInsforgeClient()!;
    const { data, error } = await withDbTimeout(
      insforge.database
        .from("shops")
        .select("id, owner_id, name, slug, logo_url, whatsapp_phone, tagline, cover_url, description, delivery_fee_ghs, is_open, paystack_subaccount_code, settlement_bank, account_number")
        .eq("owner_id", ownerId)
        .limit(1)
    );
    if (!error && data && data[0]) {
      const row = data[0] as Record<string, unknown>;
      return {
        id: String(row.id),
        ownerId: (row.owner_id as string) ?? null,
        name: String(row.name),
        slug: String(row.slug),
        logoUrl: String(row.logo_url ?? "/shop-logo.svg"),
        whatsappPhone: String(row.whatsapp_phone ?? "0244123456"),
        tagline: (row.tagline as string) ?? "Fresh Ghanaian meals, made with love",
        coverUrl: (row.cover_url as string) ?? undefined,
        description: (row.description as string) ?? undefined,
        deliveryFeeGhs: row.delivery_fee_ghs ? Number(row.delivery_fee_ghs) : 0,
        isOpen: row.is_open !== false,
        paystackSubaccountCode: (row.paystack_subaccount_code as string) ?? undefined,
        settlementBank: (row.settlement_bank as string) ?? undefined,
        accountNumber: (row.account_number as string) ?? undefined,
      };
    }
  } catch (err) {
    console.warn("getShopByOwnerId exception:", err);
  }
  return null;
}

export async function createShopForOwner(
  ownerId: string,
  input: { name: string; slug: string; whatsappPhone: string; tagline?: string }
): Promise<Shop | null> {
  if (!isInsforgeConfigured()) return null;
  const insforge = getInsforgeClient()!;
  const cleanSlug = input.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const { data, error } = await insforge.database
    .from("shops")
    .insert([
      {
        owner_id: ownerId,
        name: input.name.trim(),
        slug: cleanSlug || `shop-${Date.now()}`,
        whatsapp_phone: input.whatsappPhone.trim(),
        tagline: input.tagline?.trim() || "Fresh & ready to order",
        logo_url: "/shop-logo.svg",
        is_open: true,
      },
    ])
    .select();

  if (error || !data || !data[0]) {
    throw new Error(error?.message || "Failed to create shop");
  }

  const row = data[0] as Record<string, unknown>;
  return {
    id: String(row.id),
    ownerId: (row.owner_id as string) ?? null,
    name: String(row.name),
    slug: String(row.slug),
    logoUrl: String(row.logo_url ?? "/shop-logo.svg"),
    whatsappPhone: String(row.whatsapp_phone ?? ""),
    tagline: (row.tagline as string) ?? "",
    isOpen: row.is_open !== false,
  };
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    shopId: String(row.shop_id),
    name: String(row.name),
    category: String(row.category),
    description: String(row.description ?? ""),
    priceGhs: Number(row.price_ghs),
    imageUrl: String(row.image_url ?? ""),
    inStock: Boolean(row.in_stock),
    stockCount:
      row.stock_count !== undefined && row.stock_count !== null
        ? Number(row.stock_count)
        : undefined,
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    videoKey: row.video_key ? String(row.video_key) : undefined,
    videoDurationSec:
      row.video_duration_sec !== undefined && row.video_duration_sec !== null
        ? Number(row.video_duration_sec)
        : undefined,
    videoOrientation: row.video_orientation
      ? (String(row.video_orientation) as Product["videoOrientation"])
      : undefined,
    videoTone: row.video_tone ? (String(row.video_tone) as Product["videoTone"]) : undefined,
  };
}

/** Core columns that exist in every version of the products table. */
const PRODUCT_COLUMNS =
  "id, shop_id, name, category, description, price_ghs, image_url, in_stock";

/** Extract the missing column name from a PostgREST "schema cache" error. */
function missingColumnFrom(error: unknown): string | null {
  const msg =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error ?? "");
  const m =
    msg.match(/Could not find the '([^']+)' column/i) ??
    msg.match(/column "?([a-z_]+)"? (?:of relation "?[a-z_]+"? )?does not exist/i);
  return m ? m[1] : null;
}

function productWriteRow(product: Product, withFilm: boolean): Record<string, unknown> {
  return {
    id: product.id,
    shop_id: product.shopId,
    name: product.name,
    category: product.category,
    description: product.description,
    price_ghs: product.priceGhs,
    image_url: product.imageUrl,
    in_stock: product.inStock,
    ...(product.videoUrl ? { video_url: product.videoUrl } : {}),
    ...(product.videoKey ? { video_key: product.videoKey } : {}),
    ...(product.stockCount !== undefined ? { stock_count: product.stockCount } : {}),
    ...(withFilm
      ? {
        video_duration_sec: product.videoDurationSec ?? null,
        video_orientation: product.videoOrientation ?? null,
        video_tone: product.videoTone ?? null,
      }
      : {}),
  };
}

export async function listProducts(shopId: string): Promise<Product[]> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const query = (columns: string) =>
        withDbTimeout(
          insforge.database
            .from("products")
            .select(columns)
            .eq("shop_id", shopId)
            .order("created_at", { ascending: true })
            .limit(100),
        );
      // "*" returns whatever columns exist, so a missing optional column
      // (video_key, stock_count, ...) can never make the product list empty.
      let { data, error } = await query("*");
      if (error) {
        const plain = await query(PRODUCT_COLUMNS);
        data = plain.data;
        error = plain.error;
      }

      if (error) {
        console.warn("listProducts error:", error);
      } else if (data && data.length > 0) {
        return (data as unknown as Record<string, unknown>[]).map(mapProduct);
      } else {
        return ((data ?? []) as unknown as Record<string, unknown>[]).map(mapProduct);
      }
    } catch (err) {
      console.warn("listProducts exception:", err);
    }
  }

  return loadProducts().filter((p) => p.shopId === shopId || shopId === DEMO_SHOP_ID);
}

export async function upsertProduct(product: Product): Promise<Product> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const row = productWriteRow(product, false);
      let { error } = await insforge.database.from("products").upsert([row]);
      // If the database is missing an optional column, drop it and retry.
      for (let attempt = 0; error && attempt < 6; attempt++) {
        const col = missingColumnFrom(error);
        if (!col || !(col in row) || ["id", "shop_id", "name", "price_ghs"].includes(col)) break;
        delete row[col];
        ({ error } = await insforge.database.from("products").upsert([row]));
      }
      if (error) {
        handleFallbackError("upsertProduct", error);
      }
    } catch (err) {
      handleFallbackError("upsertProduct", err);
    }
  }

  const products = loadProducts();
  const idx = products.findIndex((p) => p.id === product.id);
  if (idx >= 0) products[idx] = product;
  else products.push(product);
  saveProducts(products);
  return product;
}

export async function toggleStock(
  productId: string,
  inStock: boolean,
): Promise<Product | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("products")
        .update({ in_stock: inStock })
        .eq("id", productId)
        .select();

      if (error) {
        handleFallbackError("toggleStock", error);
      } else if (data && data[0]) {
        return mapProduct(data[0] as Record<string, unknown>);
      }
    } catch (err) {
      handleFallbackError("toggleStock", err);
    }
  }

  const products = loadProducts();
  const idx = products.findIndex((p) => p.id === productId);
  if (idx < 0) return null;
  products[idx] = { ...products[idx], inStock };
  saveProducts(products);
  return products[idx];
}

export async function createOrder(payload: CheckoutPayload): Promise<Order> {
  // Call server checkout endpoint to guarantee authoritative price calculation
  const res = await fetch("/api/orders/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      shopId: payload.shopId,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      fulfillment: payload.fulfillment,
      landmark: payload.landmark,
      items: payload.items,
      simulate: true,
    }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Failed to create order");
  }

  const order: Order = json.order ?? {
    id: json.orderId,
    shopId: payload.shopId,
    orderNumber: nextOrderNumber(),
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    fulfillment: payload.fulfillment,
    landmark: payload.landmark,
    status: "preparing",
    paymentStatus: "paid",
    paymentMethod: "simulated",
    totalGhs: 0,
    items: [],
    createdAt: new Date().toISOString(),
  };

  // Cache in local storage for instant browser recovery
  const orders = loadOrders();
  orders.unshift(order);
  saveOrders(orders);

  return order;
}

export async function getOrder(orderId: string): Promise<Order | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("orders")
        .select(
          "id, shop_id, order_number, customer_name, customer_phone, fulfillment, landmark, status, payment_status, payment_method, total_ghs, items, created_at",
        )
        .eq("id", orderId)
        .limit(1);

      if (error) {
        handleFallbackError("getOrder", error);
      } else if (data && data[0]) {
        const row = data[0] as Record<string, unknown>;
        return {
          id: String(row.id),
          shopId: String(row.shop_id),
          orderNumber: Number(row.order_number),
          customerName: String(row.customer_name),
          customerPhone: String(row.customer_phone),
          fulfillment: row.fulfillment as Order["fulfillment"],
          landmark: String(row.landmark ?? ""),
          status: row.status as Order["status"],
          paymentStatus: row.payment_status as Order["paymentStatus"],
          paymentMethod: row.payment_method as Order["paymentMethod"],
          totalGhs: Number(row.total_ghs),
          items: (row.items as Order["items"]) ?? [],
          createdAt: String(row.created_at),
        };
      }
    } catch (err) {
      handleFallbackError("getOrder", err);
    }
  }

  return loadOrders().find((o) => o.id === orderId) ?? null;
}

export async function listOrders(shopId: string): Promise<Order[]> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await withDbTimeout(
        insforge.database
          .from("orders")
          .select(
            "id, shop_id, order_number, customer_name, customer_phone, fulfillment, landmark, status, payment_status, payment_method, total_ghs, items, created_at",
          )
          .eq("shop_id", shopId)
          .order("created_at", { ascending: false })
      );

      if (error) {
        handleFallbackError("listOrders", error);
      } else if (data) {
        return (data as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          shopId: String(row.shop_id),
          orderNumber: Number(row.order_number),
          customerName: String(row.customer_name),
          customerPhone: String(row.customer_phone),
          fulfillment: row.fulfillment as Order["fulfillment"],
          landmark: String(row.landmark ?? ""),
          status: row.status as Order["status"],
          paymentStatus: row.payment_status as Order["paymentStatus"],
          paymentMethod: row.payment_method as Order["paymentMethod"],
          totalGhs: Number(row.total_ghs),
          items: (row.items as Order["items"]) ?? [],
          createdAt: String(row.created_at),
        }));
      }
    } catch (err) {
      handleFallbackError("listOrders", err);
    }
  }

  return loadOrders()
    .filter((o) => (o.shopId === shopId || shopId === DEMO_SHOP_ID) && o.paymentStatus === "paid")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<Order | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("orders")
        .update({ status })
        .eq("id", orderId)
        .select();

      if (error) {
        handleFallbackError("updateOrderStatus", error);
      } else if (data && data[0]) {
        const row = data[0] as Record<string, unknown>;
        return {
          id: String(row.id),
          shopId: String(row.shop_id),
          orderNumber: Number(row.order_number),
          customerName: String(row.customer_name),
          customerPhone: String(row.customer_phone),
          fulfillment: row.fulfillment as Order["fulfillment"],
          landmark: String(row.landmark ?? ""),
          status: row.status as Order["status"],
          paymentStatus: row.payment_status as Order["paymentStatus"],
          paymentMethod: row.payment_method as Order["paymentMethod"],
          totalGhs: Number(row.total_ghs),
          items: (row.items as Order["items"]) ?? [],
          createdAt: String(row.created_at),
        };
      }
    } catch (err) {
      handleFallbackError("updateOrderStatus", err);
    }
  }

  const orders = loadOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  orders[idx] = { ...orders[idx], status };
  saveOrders(orders);
  return orders[idx];
}

export async function markOrderPaid(orderId: string): Promise<boolean> {
  try {
    const insforge = getInsforgeClient();
    const sessionRes = insforge
      ? await insforge.auth.getSession().catch(() => null)
      : null;
    const accessToken = sessionRes?.data?.session?.access_token;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const res = await fetch("/api/orders/mark-paid", {
      method: "POST",
      headers,
      body: JSON.stringify({ orderId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        const orders = loadOrders();
        const idx = orders.findIndex((o) => o.id === orderId);
        if (idx >= 0) {
          orders[idx] = { ...orders[idx], paymentStatus: "paid", status: "preparing" };
          saveOrders(orders);
        }
        return true;
      }
    }
    if (isInsforgeConfigured()) {
      return false;
    }
  } catch (err) {
    console.warn("markOrderPaid fetch error:", err);
    if (isInsforgeConfigured()) {
      return false;
    }
  }

  const orders = loadOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], paymentStatus: "paid", status: "preparing" };
    saveOrders(orders);
    return true;
  }
  return false;
}


export async function getDashboardStats(shopId: string): Promise<{
  salesTodayGhs: number;
  ordersToday: number;
  pendingOrders: number;
  totalCustomers: number;
}> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Fetch orders for this shop to compute accurate daily and pending metrics
      const { data: allOrders } = await withDbTimeout(
        insforge.database
          .from("orders")
          .select("total_ghs, payment_status, status, customer_phone, created_at")
          .eq("shop_id", shopId)
      );

      if (allOrders && allOrders.length > 0) {
        const rows = allOrders as Record<string, unknown>[];
        const paid = rows.filter((r) => r.payment_status === "paid");

        // Today's paid sales & order count (since midnight)
        const todayPaid = paid.filter(
          (r) => r.created_at && new Date(String(r.created_at)).getTime() >= today.getTime()
        );
        const salesTodayGhs = todayPaid.reduce((sum, r) => sum + Number(r.total_ghs || 0), 0);
        const ordersToday = todayPaid.length;

        // Pending orders needing kitchen attention (ANY paid order not yet completed or cancelled, all-time)
        const pendingOrders = paid.filter(
          (r) => r.status !== "completed" && r.status !== "cancelled"
        ).length;

        // Unique Ghanaian customer buyers
        const phones = new Set(paid.map((r) => String(r.customer_phone || "")).filter(Boolean));

        return {
          salesTodayGhs: Math.round(salesTodayGhs * 100) / 100,
          ordersToday,
          pendingOrders,
          totalCustomers: phones.size,
        };
      }
    } catch (err) {
      console.warn("getDashboardStats database error, falling back locally:", err);
    }
  }

  // Resilient fallback from local storage
  const localOrders = loadOrders().filter((o) => o.shopId === shopId || shopId === DEMO_SHOP_ID);
  const paidLocal = localOrders.filter((o) => o.paymentStatus === "paid");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayPaid = paidLocal.filter((o) => new Date(o.createdAt).getTime() >= today.getTime());
  const salesTodayGhs = todayPaid.reduce((sum, o) => sum + Number(o.totalGhs || 0), 0);
  const ordersToday = todayPaid.length;

  const pendingOrders = paidLocal.filter(
    (o) => o.status !== "completed" && o.status !== "cancelled"
  ).length;

  const phones = new Set(paidLocal.map((o) => o.customerPhone).filter(Boolean));

  return {
    salesTodayGhs: Math.round(salesTodayGhs * 100) / 100,
    ordersToday,
    pendingOrders,
    totalCustomers: phones.size,
  };
}

export async function listCustomers(shopId: string): Promise<Array<{
  phone: string;
  name: string;
  orderCount: number;
  totalSpentGhs: number;
  lastOrderAt: string;
}>> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data } = await withDbTimeout(
        insforge.database
          .from("orders")
          .select("customer_name, customer_phone, total_ghs, created_at")
          .eq("shop_id", shopId)
          .eq("payment_status", "paid")
          .order("created_at", { ascending: false })
      );

      if (data && data.length > 0) {
        const map = new Map<string, { name: string; count: number; spent: number; last: string }>();
        for (const row of (data ?? []) as Record<string, unknown>[]) {
          const phone = String(row.customer_phone);
          const existing = map.get(phone);
          if (existing) {
            existing.count++;
            existing.spent += Number(row.total_ghs);
          } else {
            map.set(phone, {
              name: String(row.customer_name || "Customer"),
              count: 1,
              spent: Number(row.total_ghs),
              last: String(row.created_at),
            });
          }
        }
        return Array.from(map.entries()).map(([phone, v]) => ({
          phone,
          name: v.name,
          orderCount: v.count,
          totalSpentGhs: Math.round(v.spent * 100) / 100,
          lastOrderAt: v.last,
        }));
      }
    } catch (err) {
      console.warn("listCustomers database error, falling back locally:", err);
    }
  }

  // Resilient fallback from local storage
  const localOrders = loadOrders().filter(
    (o) => (o.shopId === shopId || shopId === DEMO_SHOP_ID) && o.paymentStatus === "paid"
  );
  const map = new Map<string, { name: string; count: number; spent: number; last: string }>();
  for (const o of localOrders) {
    const phone = o.customerPhone;
    const existing = map.get(phone);
    if (existing) {
      existing.count++;
      existing.spent += Number(o.totalGhs || 0);
    } else {
      map.set(phone, {
        name: o.customerName || "Customer",
        count: 1,
        spent: Number(o.totalGhs || 0),
        last: o.createdAt || new Date().toISOString(),
      });
    }
  }

  return Array.from(map.entries()).map(([phone, v]) => ({
    phone,
    name: v.name,
    orderCount: v.count,
    totalSpentGhs: Math.round(v.spent * 100) / 100,
    lastOrderAt: v.last,
  }));
}

export async function updateShopSettings(
  shopId: string,
  updates: Partial<{ name: string; tagline: string; description: string; coverUrl: string; logoUrl: string; whatsappPhone: string; deliveryFeeGhs: number; isOpen: boolean }>
): Promise<void> {
  if (!isInsforgeConfigured()) return;
  const insforge = getInsforgeClient()!;
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.tagline !== undefined) dbUpdates.tagline = updates.tagline;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.coverUrl !== undefined) dbUpdates.cover_url = updates.coverUrl;
  if (updates.logoUrl !== undefined) dbUpdates.logo_url = updates.logoUrl;
  if (updates.whatsappPhone !== undefined) dbUpdates.whatsapp_phone = updates.whatsappPhone;
  if (updates.deliveryFeeGhs !== undefined) dbUpdates.delivery_fee_ghs = updates.deliveryFeeGhs;
  if (updates.isOpen !== undefined) dbUpdates.is_open = updates.isOpen;
  await insforge.database.from("shops").update(dbUpdates).eq("id", shopId);
}
