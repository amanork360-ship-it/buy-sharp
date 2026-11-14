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
    case "card":
      return "Card";
    case "simulated":
      // In production, switch to professional vendor payment label
      return isDev ? "Simulated (Dev)" : "MTN MoMo";
    default:
      return "Payment";
  }
}
