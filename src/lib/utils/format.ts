import type { Locale, LocalizedValue } from "@/lib/types/storefront";

export function pickLocale(value: LocalizedValue, locale: Locale): string {
  return locale === "ar" ? value.ar : value.en;
}

export function formatPrice(
  amount: number,
  locale: Locale,
  currencyCode = "SAR"
): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-SA", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getEffectivePrice(
  price: number,
  discountPrice?: number | null
): number {
  if (
    typeof discountPrice === "number" &&
    discountPrice > 0 &&
    discountPrice < price
  ) {
    return discountPrice;
  }
  return price;
}

export function getDiscountPercentage(
  price: number,
  discountPrice?: number | null
): number | null {
  if (
    typeof discountPrice === "number" &&
    discountPrice > 0 &&
    discountPrice < price
  ) {
    return Math.round(((price - discountPrice) / price) * 100);
  }
  return null;
}
