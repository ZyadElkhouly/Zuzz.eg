"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, Separator } from "@heroui/react";
import { Link, useRouter } from "@/i18n/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export function CartPageClient({
  currency,
  defaultShippingFee,
  freeShippingThreshold,
}: {
  currency: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
}) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } =
    useCart();

  const customShippingPrices = items
    .map((i) => i.shippingPrice)
    .filter((v): v is number => typeof v === "number" && v >= 0);
  const effectiveShipping =
    customShippingPrices.length > 0
      ? Math.max(...customShippingPrices)
      : defaultShippingFee;
  const shippingFee =
    items.length === 0
      ? 0
      : subtotal >= freeShippingThreshold
        ? 0
        : effectiveShipping;
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="atelier-container py-16">
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-hairline)]">
            <ShoppingBag className="h-6 w-6 text-[var(--ink-muted)]" />
          </div>
          <h1 className="text-2xl font-semibold">{t("emptyTitle")}</h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            {t("emptyDescription")}
          </p>
          <Button
            variant="primary"
            className="mt-6 rounded-full"
            onPress={() => router.push("/shop")}
          >
            {t("continueShopping")}
          </Button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="atelier-container py-10 md:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t("subtitle", { count: itemCount })}
          </p>
        </div>
        <Button variant="ghost" size="sm" onPress={clearCart}>
          {t("clearBag")}
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map((item, idx) => (
            <Card
              key={`${item.productId}-${item.size}-${item.color}-${idx}`}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                  <Image
                    src={item.image}
                    alt={pickLocale(item.name, locale)}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-base font-semibold hover:underline"
                      >
                        {pickLocale(item.name, locale)}
                      </Link>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        {t("size")}: {item.size} · {t("color")}: {item.color} ·{" "}
                        {item.sku}
                      </p>
                      {item.selectedOptions &&
                        item.selectedOptions.length > 0 && (
                          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            {item.selectedOptions
                              .map((o) => `${o.groupName}: ${o.choiceLabel}`)
                              .join(" · ")}
                          </p>
                        )}
                    </div>
                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      aria-label={t("remove")}
                      onPress={() =>
                        removeItem(
                          item.productId,
                          item.size,
                          item.color,
                          item.selectedOptions
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4 text-[var(--ink-muted)]" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-[var(--border-hairline)]">
                      <Button
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        onPress={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity - 1,
                            item.selectedOptions
                          )
                        }
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="min-w-9 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <Button
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        isDisabled={item.quantity >= item.maxStock}
                        onPress={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity + 1,
                            item.selectedOptions
                          )
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <p className="text-base font-semibold">
                      {formatPrice(
                        item.unitPrice * item.quantity,
                        locale,
                        currency
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-4">
          <Card className="sticky top-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <Card.Content className="space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>{t("subtotal")}</span>
                  <span>{formatPrice(subtotal, locale, currency)}</span>
                </div>
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>{t("shipping")}</span>
                  <span>
                    {shippingFee === 0
                      ? t("freeShipping")
                      : formatPrice(shippingFee, locale, currency)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                  <span>{t("total")}</span>
                  <span>{formatPrice(total, locale, currency)}</span>
                </div>
              </div>

              <Button
                variant="primary"
                fullWidth
                size="lg"
                className="rounded-full"
                onPress={() => router.push("/checkout")}
              >
                {t("checkout")}
              </Button>
              <Button
                variant="outline"
                fullWidth
                className="rounded-full"
                onPress={() => router.push("/shop")}
              >
                {t("continueShopping")}
              </Button>
            </Card.Content>
          </Card>
        </div>
      </div>
    </div>
  );
}
