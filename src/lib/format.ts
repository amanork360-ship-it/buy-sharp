import type { Shop } from "@/lib/types";

export function formatGhs(amount: number): string {
  const safe = typeof amount === "number" && !Number.isNaN(amount) ? amount : 0;
  return `GHS ${safe.toFixed(2)}`;
}

export function formatGhsCompact(amount: number): string {
  const safe = typeof amount === "number" && !Number.isNaN(amount) ? amount : 0;
  const whole = Number.isInteger(safe) ? safe.toFixed(0) : safe.toFixed(2);
  return `GHS ${whole}`;
}

export function formatOrderNumber(n: number): string {
  return `#${String(n).padStart(3, "0")}`;
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

/** Convert Ghana local mobile (0XXXXXXXXX) to wa.me digits (233XXXXXXXXX). */
export function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0") && digits.length === 10) {
    return `233${digits.slice(1)}`;
  }
  return digits;
}

export function paymentMethodLabel(method: string | null): string {
  const isDev = process.env.NODE_ENV === "development";

  switch (method) {
    case "mtn_momo":
      return "MTN MoMo";
    case "telecel_cash":
      return "Telecel Cash";
    case "momo_direct":
      return "Mobile Money";
    case "card":
      return "Card";
    case "simulated":
      return isDev ? "Simulated (Dev)" : "MTN MoMo";
    default:
      return "Payment";
  }
}

/** Number the customer should send Mobile Money to. */
export function shopMomoNumber(shop: Pick<Shop, "whatsappPhone" | "accountNumber" | "settlementBank">): string {
  const bank = (shop.settlementBank ?? "").toUpperCase();
  const isWallet = ["MTN", "VOD", "TELECEL", "ATL", "TIGO", "AIRTEL"].some((token) =>
    bank.includes(token),
  );
  const wallet = shop.accountNumber?.replace(/\s/g, "") ?? "";
  if (isWallet && wallet.length >= 10) return wallet;
  return shop.whatsappPhone;
}

export function shopMomoNetwork(
  shop: Pick<Shop, "settlementBank">,
): string {
  const bank = (shop.settlementBank ?? "").toUpperCase();
  if (bank.includes("MTN")) return "MTN MoMo";
  if (bank.includes("VOD") || bank.includes("TELECEL")) return "Telecel Cash";
  if (bank.includes("ATL") || bank.includes("TIGO") || bank.includes("AIRTEL")) {
    return "AirtelTigo Money";
  }
  return "MTN MoMo, Telecel Cash, or AirtelTigo";
}

/** Ghana local mobile, 0XXXXXXXXX, which USSD menus expect. */
export function toLocalGhPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233") && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  if (digits.startsWith("0")) return digits.slice(0, 10);
  if (digits.length === 9) return `0${digits}`;
  return digits;
}

/**
 * Opens the phone dialer on the wallet's send-money code with the shop
 * number and amount already filled in. The customer presses call/send, then their PIN.
 * MTN: *170# → Send Money → MoMo user. Telecel and AT: *110# → Send Money.
 */
export function momoDialHref(
  shop: Pick<Shop, "whatsappPhone" | "accountNumber" | "settlementBank">,
  amountGhs: number,
): string {
  const number = toLocalGhPhone(shopMomoNumber(shop));
  const safe = typeof amountGhs === "number" && !Number.isNaN(amountGhs) ? amountGhs : 0;
  const amount = Number.isInteger(safe) ? String(safe) : safe.toFixed(2);
  const bank = (shop.settlementBank ?? "").toUpperCase();
  const telecelOrAt =
    bank.includes("VOD") ||
    bank.includes("TELECEL") ||
    bank.includes("ATL") ||
    bank.includes("TIGO") ||
    bank.includes("AIRTEL");
  const prefix = telecelOrAt ? "*110*1*1" : "*170*1*1";
  const code = `${prefix}*${number}*${amount}#`;
  return `tel:${code.replaceAll("#", "%23")}`;
}
