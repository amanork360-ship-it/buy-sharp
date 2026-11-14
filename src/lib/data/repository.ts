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

function handleFallbackError(operation: string, error: unknown) {
  const isProd = process.env.NODE_ENV === "production";
  const allowMockInProd = process.env.NEXT_PUBLIC_ENABLE_MOCK_STORAGE === "true";

  if (isProd && !allowMockInProd) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Database error in ${operation}: ${msg}. Fallback to localStorage is blocked in production.`,
    );
  }
}

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("shops")
        .select("id, owner_id, name, slug, logo_url, whatsapp_phone, tagline")
        .eq("slug", slug)
        .limit(1);

      if (error) {
        handleFallbackError("getShopBySlug", error);
      } else if (data && data[0]) {
        const row = data[0] as Record<string, string>;
        return {
          id: row.id,
          ownerId: row.owner_id ?? null,
          name: row.name,
          slug: row.slug,
          logoUrl: row.logo_url,
          whatsappPhone: row.whatsapp_phone,
          tagline: row.tagline,
        };
      }
    } catch (err) {
      handleFallbackError("getShopBySlug", err);
    }
  }

  if (slug === seedShop.slug) return { ...seedShop };
  return null;
}

export async function listProducts(shopId: string): Promise<Product[]> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("products")
        .select(
          "id, shop_id, name, category, description, price_ghs, image_url, in_stock",
        )
        .eq("shop_id", shopId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (error) {
        handleFallbackError("listProducts", error);
      } else if (data && data.length > 0) {
        return (data as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          shopId: String(row.shop_id),
          name: String(row.name),
          category: String(row.category),
          description: String(row.description ?? ""),
          priceGhs: Number(row.price_ghs),
          imageUrl: String(row.image_url ?? ""),
          inStock: Boolean(row.in_stock),
        }));
      }
    } catch (err) {
      handleFallbackError("listProducts", err);
    }
  }

  return loadProducts().filter((p) => p.shopId === shopId || shopId === DEMO_SHOP_ID);
}

export async function upsertProduct(product: Product): Promise<Product> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { error } = await insforge.database.from("products").upsert([
        {
          id: product.id,
          shop_id: product.shopId,
          name: product.name,
          category: product.category,
          description: product.description,
          price_ghs: product.priceGhs,
          image_url: product.imageUrl,
          in_stock: product.inStock,
        },
      ]);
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
        const row = data[0] as Record<string, unknown>;
        return {
          id: String(row.id),
          shopId: String(row.shop_id),
          name: String(row.name),
          category: String(row.category),
          description: String(row.description ?? ""),
          priceGhs: Number(row.price_ghs),
          imageUrl: String(row.image_url ?? ""),
          inStock: Boolean(row.in_stock),
        };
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
      const { data, error } = await insforge.database
        .from("orders")
        .select(
          "id, shop_id, order_number, customer_name, customer_phone, fulfillment, landmark, status, payment_status, payment_method, total_ghs, items, created_at",
        )
        .eq("shop_id", shopId)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false });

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
