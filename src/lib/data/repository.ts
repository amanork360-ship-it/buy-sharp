import { seedShop } from "@/lib/data/seed";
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
 * Mock-first repository. When InsForge env is present, methods attempt the SDK
 * and fall back to localStorage on error so the UI stays usable.
 */

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  if (isInsforgeConfigured()) {
    try {
      const insforge = getInsforgeClient()!;
      const { data, error } = await insforge.database
        .from("shops")
        .select("id, name, slug, logo_url, whatsapp_phone, tagline")
        .eq("slug", slug)
        .limit(1);
      if (!error && data?.[0]) {
        const row = data[0] as Record<string, string>;
        return {
          id: row.id,
          name: row.name,
          slug: row.slug,
          logoUrl: row.logo_url,
          whatsappPhone: row.whatsapp_phone,
          tagline: row.tagline,
        };
      }
    } catch {
      /* fall through to mock */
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
        .limit(100);
      if (!error && data) {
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
    } catch {
      /* fall through */
    }
  }
  return loadProducts().filter((p) => p.shopId === shopId);
}

export async function upsertProduct(
  product: Product,
): Promise<Product> {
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
  const products = loadProducts();
  const idx = products.findIndex((p) => p.id === productId);
  if (idx < 0) return null;
  products[idx] = { ...products[idx], inStock };
  saveProducts(products);
  return products[idx];
}

export async function createOrder(payload: CheckoutPayload): Promise<Order> {
  const order: Order = {
    id: `order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    shopId: payload.shopId,
    orderNumber: nextOrderNumber(),
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    fulfillment: payload.fulfillment,
    landmark: payload.landmark,
    status: "preparing",
    paymentStatus: "paid",
    paymentMethod: payload.paymentMethod,
    totalGhs: payload.totalGhs,
    items: payload.items,
    createdAt: new Date().toISOString(),
  };
  const orders = loadOrders();
  orders.unshift(order);
  saveOrders(orders);
  return order;
}

export async function getOrder(orderId: string): Promise<Order | null> {
  return loadOrders().find((o) => o.id === orderId) ?? null;
}

export async function listOrders(shopId: string): Promise<Order[]> {
  return loadOrders()
    .filter((o) => o.shopId === shopId && o.paymentStatus === "paid")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<Order | null> {
  const orders = loadOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  orders[idx] = { ...orders[idx], status };
  saveOrders(orders);
  return orders[idx];
}
