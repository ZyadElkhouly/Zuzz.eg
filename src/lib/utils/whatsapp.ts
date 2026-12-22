export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function buildWhatsAppClickToChatUrl(
  businessPhone: string,
  message: string
): string {
  const digits = normalizePhoneDigits(businessPhone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatDateInTimezone(
  date: Date,
  timezone: string,
  locale: "en" | "ar"
): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
      timeZone: timezone || "Asia/Riyadh",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}
