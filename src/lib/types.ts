export type FulfillmentType = "delivery" | "pickup";

export type OrderStatus = "preparing" | "completed";

export type PaymentStatus = "pending" | "paid" | "failed";

export type PaymentMethod =
  | "mtn_momo"
  | "telecel_cash"
  | "card"
  | "simulated";

export interface Shop {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  whatsappPhone: string;
  tagline?: string;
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
  items: OrderItem[];
  totalGhs: number;
  paymentMethod: PaymentMethod;
}
