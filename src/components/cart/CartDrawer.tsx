"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Button, Drawer, EmptyState, Separator } from "@heroui/react";
import { Link, useRouter } from "@/i18n/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export function CartDrawer({
  freeShippingThreshold,
  defaultShippingFee,
  currency,
}: {
  freeShippingThreshold: number;
  defaultShippingFee: number;
  currency: string;
}) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const {
    items,
    itemCount,
    subtotal,
    isDrawerOpen,
    setDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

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

  return (
    <Drawer.Root isOpen={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <Drawer.Backdrop isDismissable>
        <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
          <Drawer.Dialog className="flex h-full w-full max-w-md flex-col bg-[var(--bg-canvas)] p-6">
            <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div>
                <Drawer.Heading className="text-lg font-semibold">
                  {t("title")}
                </Drawer.Heading>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("subtitle", { count: itemCount })}
                </p>
              </div>
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                onPress={closeDrawer}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </Drawer.Header>

            <Drawer.Body className="flex-1 overflow-y-auto py-5">
              {items.length === 0 ? (
                <EmptyState className="py-16 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <ShoppingBag className="h-5 w-5 text-[var(--ink-muted)]" />
                  </div>
                  <p className="text-base font-medium">{t("emptyTitle")}</p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    {t("emptyDescription")}
                  </p>
                  <Button
                    variant="primary"
                    className="mt-6"
                    onPress={() => {
                      closeDrawer();
                      router.push("/shop");
                    }}
                  >
                    {t("continueShopping")}
                  </Button>
                </EmptyState>
              ) : (
                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${item.size}-${item.color}-${idx}`}
                      className="flex gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3"
                    >
                      <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                        <Image
                          src={item.image}
                          alt={pickLocale(item.name, locale)}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={closeDrawer}
                              className="text-sm font-medium text-[var(--ink-primary)] hover:underline"
                            >
                              {pickLocale(item.name, locale)}
                            </Link>
                            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                              {t("size")}: {item.size} · {t("color")}:{" "}
                              {item.color}
                            </p>
                            {item.selectedOptions &&
                              item.selectedOptions.length > 0 && (
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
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
                            <Trash2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                          </Button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)]">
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
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="min-w-7 text-center text-xs font-medium">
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
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>

                          <p className="text-sm font-semibold">
                            {formatPrice(
                              item.unitPrice * item.quantity,
                              locale,
                              currency
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Drawer.Body>

            {items.length > 0 && (
              <Drawer.Footer className="flex-col gap-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="w-full space-y-2 text-sm">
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

                <div className="grid w-full grid-cols-2 gap-2.5 pt-2">
                  <Button
                    variant="outline"
                    fullWidth
                    onPress={() => {
                      closeDrawer();
                      router.push("/cart");
                    }}
                  >
                    {t("viewBag")}
                  </Button>
                  <Button
                    variant="primary"
                    fullWidth
                    onPress={() => {
                      closeDrawer();
                      router.push("/checkout");
                    }}
                  >
                    {t("checkout")}
                  </Button>
                </div>
              </Drawer.Footer>
            )}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer.Root>
  );
}
