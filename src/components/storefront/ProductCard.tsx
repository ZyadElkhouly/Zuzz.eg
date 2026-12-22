"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Card, Chip } from "@heroui/react";
import { Link } from "@/i18n/navigation";
import {
  formatPrice,
  getDiscountPercentage,
  getEffectivePrice,
  pickLocale,
} from "@/lib/utils/format";
import type { Locale, ProductDTO } from "@/lib/types/storefront";

export function ProductCard({
  product,
  currency = "SAR",
}: {
  product: ProductDTO;
  currency?: string;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("shop");

  const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
  const discountPercent = getDiscountPercentage(
    product.price,
    product.discountPrice
  );
  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <Link href={`/products/${product.slug}`} className="group block h-full">
      <Card
        variant="default"
        className="h-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-shadow duration-200 group-hover:shadow-md"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={pickLocale(product.name, locale)}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--ink-muted)]">
              ATELIER
            </div>
          )}

          <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
            {discountPercent && !isOutOfStock && (
              <Chip color="warning" variant="primary" size="sm">
                <Chip.Label>
                  {t("saleBadge", { percent: discountPercent })}
                </Chip.Label>
              </Chip>
            )}
            {isOutOfStock && (
              <Chip color="danger" variant="primary" size="sm">
                <Chip.Label>{t("outOfStock")}</Chip.Label>
              </Chip>
            )}
          </div>
        </div>

        <Card.Content className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div>
            {product.category && (
              <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                {pickLocale(product.category.name, locale)}
              </p>
            )}
            <h3 className="mt-1 line-clamp-1 text-sm leading-relaxed font-semibold text-[var(--ink-primary)]">
              {pickLocale(product.name, locale)}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                {formatPrice(effectivePrice, locale, currency)}
              </span>
              {discountPercent && (
                <span className="text-xs text-[var(--ink-muted)] line-through">
                  {formatPrice(product.price, locale, currency)}
                </span>
              )}
            </div>

            {product.colors.length > 0 && (
              <div className="flex items-center gap-1">
                {product.colors.slice(0, 3).map((color) => (
                  <span
                    key={color.hex}
                    title={pickLocale(color.name, locale)}
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
            )}
          </div>
        </Card.Content>
      </Card>
    </Link>
  );
}
