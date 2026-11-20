export type FulfillmentType = "delivery" | "pickup";

export type OrderStatus = "pending" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed";

export type PaymentMethod =
  | "mtn_momo"
  | "telecel_cash"
  | "card"
  | "simulated";

export interface Shop {
  id: string;
  ownerId?: string | null;
  name: string;
  slug: string;
  logoUrl: string;
  whatsappPhone: string;
  tagline?: string;
  description?: string;
  coverUrl?: string;
  deliveryFeeGhs?: number;
  isOpen?: boolean;
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  category: string;
  description: string;
  priceGhs: number;
  imageUrl: string;
  inStock: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPriceGhs: number;
}

export interface Order {
  id: string;
  shopId: string;
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentType;
  landmark: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  totalGhs: number;
  items: OrderItem[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  shopId: string;
  provider: string;
  reference: string;
  amountGhs: number;
  currency: string;
  status: "pending" | "success" | "failed";
  channel?: string | null;
  paidAt?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CheckoutPayload {
  shopId: string;
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentType;
  landmark: string;
  items: { productId: string; quantity: number }[];
  paymentMethod?: PaymentMethod;
}
