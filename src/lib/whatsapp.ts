import type { Order, Shop } from "@/lib/types";
import {
  formatGhs,
  formatOrderNumber,
  paymentMethodLabel,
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
    `*Total Paid: ${formatGhs(order.totalGhs)}*`,
    `Paid via ${paymentMethodLabel(order.paymentMethod)}`,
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

export function waMeUrl(phone: string, text: string): string {
  const digits = toWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
