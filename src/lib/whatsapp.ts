import type { Order, Shop } from "@/lib/types";
import {
  formatGhs,
  formatOrderNumber,
  formatPhoneDisplay,
  paymentMethodLabel,
  shopMomoNumber,
  toWhatsAppDigits,
} from "@/lib/format";

export function buildReceiptMessage(
  order: Order,
  shop: Shop,
  receiptUrl: string,
): string {
  const lines = [
    `*${shop.name} — Receipt*`,
    `Order ${formatOrderNumber(order.orderNumber)}`,
    `Customer: ${order.customerName}`,
    "",
    ...order.items.map(
      (i) =>
        `• ${i.quantity}x ${i.name} — ${formatGhs(i.unitPriceGhs * i.quantity)}`,
    ),
    "",
    order.paymentStatus === "paid"
      ? `*Total Paid: ${formatGhs(order.totalGhs)}*`
      : `*Amount to send: ${formatGhs(order.totalGhs)}*`,
    order.paymentStatus === "paid"
      ? `Paid via ${paymentMethodLabel(order.paymentMethod)}`
      : `Pay by Mobile Money to ${formatPhoneDisplay(shopMomoNumber(shop))}`,
    order.fulfillment === "delivery"
      ? `Deliver to: ${order.landmark}`
      : "Pickup order",
    "",
    `View receipt: ${receiptUrl}`,
  ];
  return lines.join("\n");
}

export function buildRiderInfo(order: Order): string {
  const landmark =
    order.fulfillment === "delivery"
      ? `Deliver to: ${order.landmark}`
      : "Pickup";
  return `Order ${formatOrderNumber(order.orderNumber)} | ${order.customerName} | ${order.customerPhone.replace(/\s/g, "")} | ${landmark}`;
}

export function buildMomoSentMessage(order: Order, shop: Shop): string {
  return [
    `Hello ${shop.name}, I sent ${formatGhs(order.totalGhs)} for order ${formatOrderNumber(order.orderNumber)}.`,
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    order.fulfillment === "delivery"
      ? `Deliver to: ${order.landmark}`
      : "Pickup order",
    "Please confirm once it shows on your phone.",
  ].join("\n");
}

export function waMeUrl(phone: string, text: string): string {
  const digits = toWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
