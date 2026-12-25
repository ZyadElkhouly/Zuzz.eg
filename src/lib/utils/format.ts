import type { Locale, LocalizedValue } from "@/lib/types/storefront";

export function pickLocale(value: LocalizedValue, locale: Locale): string {
  return locale === "ar" ? value.ar : value.en;
}

export function formatPrice(
  amount: number,
  locale: Locale,
  currencyCode = "EGP"
): string {
  const numberLocale =
    currencyCode === "EGP"
      ? locale === "ar"
        ? "ar-EG"
        : "en-EG"
      : locale === "ar"
        ? "ar-SA"
        : "en-SA";

  return new Intl.NumberFormat(numberLocale, {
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
