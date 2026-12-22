"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Check, Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { Button, Chip, Separator, toast } from "@heroui/react";
import { useCart } from "@/components/providers/CartProvider";
import {
  formatPrice,
  getDiscountPercentage,
  getEffectivePrice,
  pickLocale,
} from "@/lib/utils/format";
import type { Locale, ProductDTO } from "@/lib/types/storefront";

export function ProductDetailClient({
  product,
  currency,
  freeShippingThreshold,
}: {
  product: ProductDTO;
  currency: string;
  freeShippingThreshold: number;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("product");
  const shopT = useTranslations("shop");
  const { addItem, openDrawer } = useCart();

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || "One Size");
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedCustomChoices, setSelectedCustomChoices] = useState<
    Record<string, string>
  >(() => {
    const initial: Record<string, string> = {};
    for (const group of product.customOptions || []) {
      if (group.required && group.choices.length > 0) {
        initial[group.id] = group.choices[0].id;
      }
    }
    return initial;
  });
  const [quantity, setQuantity] = useState(1);

  const baseEffectivePrice = getEffectivePrice(
    product.price,
    product.discountPrice
  );
  const selectedOptionsPayload = (product.customOptions || [])
    .map((group) => {
      const choiceId = selectedCustomChoices[group.id];
      const choice = group.choices.find((c) => c.id === choiceId);
      if (!choice) return null;
      return {
        groupId: group.id,
        groupName: pickLocale(group.name, locale),
        choiceId: choice.id,
        choiceLabel: pickLocale(choice.label, locale),
        extraPrice: choice.extraPrice || 0,
      };
    })
    .filter((o): o is NonNullable<typeof o> => o !== null);

  const optionsExtraPrice = selectedOptionsPayload.reduce(
    (sum, o) => sum + o.extraPrice,
    0
  );
  const effectivePrice = baseEffectivePrice + optionsExtraPrice;
  const discountPercent = getDiscountPercentage(
    product.price,
    product.discountPrice
  );
  const isOutOfStock = product.stockQuantity <= 0;
  const activeColor = product.colors[selectedColorIndex];

  const handleAddToBag = () => {
    if (isOutOfStock) return;
    const colorLabel = activeColor
      ? pickLocale(activeColor.name, locale)
      : "Default";

    const result = addItem({
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      image: product.images[0] || "",
      size: selectedSize,
      color: colorLabel,
      colorHex: activeColor?.hex || "#141413",
      selectedOptions: selectedOptionsPayload,
      shippingPrice: product.shippingPrice ?? null,
      unitPrice: effectivePrice,
      originalPrice: product.price + optionsExtraPrice,
      quantity,
      maxStock: product.stockQuantity,
    });

    if (result.added) {
      toast.success(t("addedToBag"));
      openDrawer();
    } else if (result.clamped) {
      toast.warning(t("availableStock", { count: product.stockQuantity }));
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Gallery */}
      <div className="space-y-4 lg:col-span-7">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-neutral-100">
          {product.images[activeImage] && (
            <Image
              src={product.images[activeImage]}
              alt={pickLocale(product.name, locale)}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover"
            />
          )}
        </div>

        {product.images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {product.images.map((img, idx) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border transition-all ${
                  activeImage === idx
                    ? "border-[var(--ink-primary)] ring-1 ring-[var(--ink-primary)]"
                    : "border-[var(--border-hairline)] opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={img}
                  alt={`${pickLocale(product.name, locale)} ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info & Actions */}
      <div className="space-y-6 lg:col-span-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {product.category && (
              <p className="text-xs font-semibold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                {pickLocale(product.category.name, locale)}
              </p>
            )}
            <span className="text-xs text-[var(--ink-muted)]">
              {t("sku")}: {product.sku}
            </span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            {pickLocale(product.name, locale)}
          </h1>

          <div className="flex items-center gap-3 pt-1">
            <span className="text-2xl font-semibold">
              {formatPrice(effectivePrice, locale, currency)}
            </span>
            {discountPercent && (
              <>
                <span className="text-base text-[var(--ink-muted)] line-through">
                  {formatPrice(product.price, locale, currency)}
                </span>
                <Chip color="warning" variant="soft" size="sm">
                  <Chip.Label>
                    {shopT("saleBadge", { percent: discountPercent })}
                  </Chip.Label>
                </Chip>
              </>
            )}
          </div>
        </div>

        <Separator />

        {/* Color Selector */}
        {product.colors.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {t("selectColor")}
              </span>
              <span className="font-medium text-[var(--ink-primary)]">
                {activeColor ? pickLocale(activeColor.name, locale) : ""}
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color, idx) => {
                const isSelected = selectedColorIndex === idx;
                return (
                  <button
                    key={color.hex}
                    type="button"
                    onClick={() => setSelectedColorIndex(idx)}
                    aria-label={pickLocale(color.name, locale)}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? "border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)] ring-offset-2"
                        : "border-black/20"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  >
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-white drop-shadow" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size Selector */}
        {product.sizes.length > 0 && (
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t("selectSize")}
            </span>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <Button
                    key={size}
                    type="button"
                    variant={isSelected ? "primary" : "outline"}
                    size="sm"
                    onPress={() => setSelectedSize(size)}
                    className="min-w-12"
                  >
                    {size}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Options */}
        {(product.customOptions || []).map((group) => (
          <div key={group.id} className="space-y-2.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {pickLocale(group.name, locale)}
            </span>
            <div className="flex flex-wrap gap-2">
              {group.choices.map((ch) => {
                const isSelected = selectedCustomChoices[group.id] === ch.id;
                return (
                  <Button
                    key={ch.id}
                    type="button"
                    variant={isSelected ? "primary" : "outline"}
                    size="sm"
                    onPress={() =>
                      setSelectedCustomChoices((prev) => ({
                        ...prev,
                        [group.id]:
                          !group.required && prev[group.id] === ch.id
                            ? ""
                            : ch.id,
                      }))
                    }
                  >
                    <span>{pickLocale(ch.label, locale)}</span>
                    {ch.extraPrice > 0 && (
                      <span className="opacity-80">
                        (+{formatPrice(ch.extraPrice, locale, currency)})
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Stock & Quantity */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t("quantity")}
            </span>
            {isOutOfStock ? (
              <Chip color="danger" variant="soft" size="sm">
                <Chip.Label>{t("outOfStock")}</Chip.Label>
              </Chip>
            ) : (
              <Chip color="success" variant="soft" size="sm">
                <Chip.Label>
                  {t("availableStock", { count: product.stockQuantity })}
                </Chip.Label>
              </Chip>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1">
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                isDisabled={isOutOfStock || quantity <= 1}
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="min-w-10 text-center text-sm font-semibold">
                {quantity}
              </span>
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                isDisabled={isOutOfStock || quantity >= product.stockQuantity}
                onPress={() =>
                  setQuantity((q) => Math.min(product.stockQuantity, q + 1))
                }
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>

            <Button
              variant="primary"
              fullWidth
              size="lg"
              isDisabled={isOutOfStock}
              onPress={handleAddToBag}
              className="gap-2 rounded-full"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{isOutOfStock ? t("outOfStock") : t("addToBag")}</span>
            </Button>
          </div>
        </div>

        <Separator />

        {/* Description */}
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {t("description")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
            {pickLocale(product.description, locale)}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--ink-muted)]">
          <Truck className="h-4 w-4 shrink-0 text-[var(--ink-primary)]" />
          <span>
            {typeof product.shippingPrice === "number"
              ? t("customShippingNote", {
                  fee: formatPrice(product.shippingPrice, locale, currency),
                })
              : t("shippingNote", {
                  threshold: formatPrice(
                    freeShippingThreshold,
                    locale,
                    currency
                  ),
                })}
          </span>
        </div>
      </div>
    </div>
  );
}
