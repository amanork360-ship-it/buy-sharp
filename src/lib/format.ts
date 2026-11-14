export function formatGhs(amount: number): string {
  return `GHS ${amount.toFixed(2)}`;
}

export function formatGhsCompact(amount: number): string {
  const whole = Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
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
  switch (method) {
    case "mtn_momo":
      return "MTN MoMo";
    case "telecel_cash":
      return "Telecel Cash";
    case "card":
      return "Card";
    case "simulated":
      return "Simulated (Dev)";
    default:
      return "Payment";
  }
}
