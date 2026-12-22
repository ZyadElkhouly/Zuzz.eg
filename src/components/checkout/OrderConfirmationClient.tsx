"use client";

import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Card, Chip, EmptyState, Separator } from "@heroui/react";
import { Link } from "@/i18n/navigation";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale, OrderDTO } from "@/lib/types/storefront";

export function OrderConfirmationClient({
  order,
  currency,
}: {
  order: OrderDTO | null;
  currency: string;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("orderConfirmation");
  const cartT = useTranslations("cart");

  if (!order) {
    return (
      <div className="atelier-container py-16">
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 text-center">
          <h1 className="text-2xl font-semibold">{t("notFoundTitle")}</h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            {t("notFoundDesc")}
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex h-10 items-center rounded-full bg-[var(--ink-primary)] px-6 text-sm font-medium text-white"
          >
            {t("continueShopping")}
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="atelier-container py-10 md:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)] uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("title", { name: order.guestInfo.fullName })}
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
        </div>

        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <Card.Content className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("orderNumber")}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold">
                  {order.orderNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("customerCode")}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold">
                  {order.customerCode}
                </p>
              </div>
              {order.invoiceNumber && (
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("invoiceNumber")}
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold">
                    {order.invoiceNumber}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-[var(--ink-muted)]">{t("status")}</p>
                <div className="mt-1">
                  <Chip color="warning" variant="soft" size="sm">
                    <Chip.Label>{t("statusPending")}</Chip.Label>
                  </Chip>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-emerald-900">
                    {t("whatsappReadyTitle")}
                  </p>
                  <p className="text-emerald-800">{t("whatsappReadyDesc")}</p>
                </div>
              </div>
              <a
                href={order.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t("sendOnWhatsapp")}</span>
              </a>
            </div>

            <Separator />

            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                {t("deliveryTo")}
              </p>
              <p className="font-medium">{order.guestInfo.fullName}</p>
              <p className="text-[var(--ink-muted)]">
                {order.guestInfo.phone}
                {order.guestInfo.whatsapp &&
                order.guestInfo.whatsapp !== order.guestInfo.phone
                  ? ` · WhatsApp: ${order.guestInfo.whatsapp}`
                  : ""}
              </p>
              <p className="text-[var(--ink-muted)]">
                {order.guestInfo.city} — {order.guestInfo.address}
              </p>
              {order.guestInfo.notes && (
                <p className="text-xs text-[var(--ink-muted)]">
                  {order.guestInfo.notes}
                </p>
              )}
            </div>

            <Separator />

            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                {t("itemsTitle")}
              </p>
              {order.items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {pickLocale(item.name, locale)}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {item.size} · {item.color} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold">
                    {formatPrice(item.lineTotal, locale, currency)}
                  </p>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>{cartT("subtotal")}</span>
                <span>{formatPrice(order.subtotal, locale, currency)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>{cartT("shipping")}</span>
                <span>
                  {order.shippingFee === 0
                    ? cartT("freeShipping")
                    : formatPrice(order.shippingFee, locale, currency)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <span>{cartT("total")}</span>
                <span>{formatPrice(order.total, locale, currency)}</span>
              </div>
            </div>
          </Card.Content>
        </Card>

        <div className="text-center">
          <Link
            href="/shop"
            className="inline-flex h-11 items-center rounded-full bg-[var(--ink-primary)] px-7 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    </div>
  );
}
