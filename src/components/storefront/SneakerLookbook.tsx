"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ShoppingBag,
} from "lucide-react";
import { Button, Chip, Separator, toast } from "@heroui/react";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/providers/CartProvider";
import {
  formatPrice,
  getDiscountPercentage,
  getEffectivePrice,
  pickLocale,
} from "@/lib/utils/format";
import {
  getAvailableSizes,
  getSizeStock,
  resolveActiveVariant,
  resolveColorImages,
} from "@/lib/utils/product-variants";
import type { Locale, ProductDTO } from "@/lib/types/storefront";

interface SneakerLookbookProps {
  products: ProductDTO[];
  currency: string;
}

function getCircularOffset(index: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function SneakerLookbook({ products, currency }: SneakerLookbookProps) {
  const locale = useLocale() as Locale;
  const isRtl = locale === "ar";
  const t = useTranslations("home");
  const lookbookT = useTranslations("lookbook");
  const productT = useTranslations("product");
  const shopT = useTranslations("shop");
  const { addItem, openDrawer } = useCart();

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedColorByProduct, setSelectedColorByProduct] = useState<
    Record<string, number>
  >({});
  const [selectedSizeByProduct, setSelectedSizeByProduct] = useState<
    Record<string, string>
  >({});
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const dragStartX = useRef<number | null>(null);
  const dragDeltaX = useRef(0);
  const didDrag = useRef(false);
  const lastWheelAt = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) setIsAutoPlaying(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const safeActiveIndex =
    products.length > 0 ? activeIndex % products.length : 0;
  const activeProduct = products[safeActiveIndex];

  const goNext = useCallback(() => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % products.length);
  }, [products.length]);

  const goPrev = useCallback(() => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
  }, [products.length]);

  useEffect(() => {
    if (
      !isAutoPlaying ||
      isHovering ||
      prefersReducedMotion ||
      products.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(goNext, 4800);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHovering, prefersReducedMotion, products.length, goNext]);

  const selectedColorIndex = activeProduct
    ? selectedColorByProduct[activeProduct.id] ?? 0
    : 0;

  const activeColor = activeProduct?.colors[selectedColorIndex];
  const availableSizes = useMemo(
    () => (activeProduct ? getAvailableSizes(activeProduct) : []),
    [activeProduct]
  );

  const selectedSize = useMemo(() => {
    if (!activeProduct) return "41";
    const stored = selectedSizeByProduct[activeProduct.id];
    if (stored && availableSizes.includes(stored)) return stored;
    const firstInStock = availableSizes.find(
      (sz) => getSizeStock(activeProduct, sz, selectedColorIndex) > 0
    );
    return firstInStock || availableSizes[0] || "41";
  }, [activeProduct, selectedSizeByProduct, availableSizes, selectedColorIndex]);

  if (!activeProduct) {
    return null;
  }

  const hasVariants = Boolean(
    activeProduct.variants && activeProduct.variants.length > 0
  );
  const activeVariant = resolveActiveVariant(
    activeProduct,
    selectedSize,
    activeColor
  );
  const currentStock = hasVariants
    ? activeVariant?.stockQuantity ?? 0
    : activeProduct.stockQuantity;
  const isOutOfStock = currentStock <= 0;
  const effectivePrice = getEffectivePrice(
    activeProduct.price,
    activeProduct.discountPrice
  );
  const discountPercent = getDiscountPercentage(
    activeProduct.price,
    activeProduct.discountPrice
  );
  const activeImages = resolveColorImages(activeProduct, activeColor);
  const displaySku = activeVariant?.sku || activeProduct.sku;

  const handleSelectColor = (productId: string, colorIdx: number) => {
    setSelectedColorByProduct((prev) => ({ ...prev, [productId]: colorIdx }));
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const sizes = getAvailableSizes(prod);
    const currentSize = selectedSizeByProduct[productId] || sizes[0];
    if (currentSize && getSizeStock(prod, currentSize, colorIdx) <= 0) {
      const fallback = sizes.find((s) => getSizeStock(prod, s, colorIdx) > 0);
      if (fallback) {
        setSelectedSizeByProduct((prev) => ({ ...prev, [productId]: fallback }));
      }
    }
  };

  const handleAddToBag = () => {
    if (isOutOfStock) return;
    const colorLabel = activeColor
      ? pickLocale(activeColor.name, locale)
      : "Default";

    const result = addItem({
      productId: activeProduct.id,
      variantId: activeVariant?.id,
      slug: activeProduct.slug,
      sku: displaySku,
      name: activeProduct.name,
      image: activeImages[0] || activeProduct.images[0] || "",
      size: selectedSize,
      color: colorLabel,
      colorHex: activeColor?.hex || "#172C49",
      selectedOptions: [],
      shippingPrice: activeProduct.shippingPrice ?? null,
      unitPrice: effectivePrice,
      originalPrice: activeProduct.price,
      quantity: 1,
      maxStock: currentStock,
    });

    if (result.added) {
      toast.success(productT("addedToBag"));
      openDrawer();
    } else if (result.clamped) {
      toast.warning(productT("availableStock", { count: currentStock }));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    dragDeltaX.current = 0;
    didDrag.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    dragDeltaX.current = e.clientX - dragStartX.current;
    if (Math.abs(dragDeltaX.current) > 10) {
      didDrag.current = true;
    }
  };

  const handlePointerUp = () => {
    if (dragStartX.current === null) return;
    const delta = dragDeltaX.current;
    dragStartX.current = null;
    dragDeltaX.current = 0;
    if (Math.abs(delta) > 45) {
      const swipedForward = isRtl ? delta > 0 : delta < 0;
      if (swipedForward) goNext();
      else goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (products.length <= 1) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    const primary = absX > absY ? e.deltaX : e.deltaY;
    if (Math.abs(primary) < 18) return;

    const now = Date.now();
    if (now - lastWheelAt.current < 320) return;
    lastWheelAt.current = now;

    if (primary > 0) goNext();
    else goPrev();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (isRtl) goPrev();
      else goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (isRtl) goNext();
      else goPrev();
    }
  };

  const relatedLooks = products.filter((_, idx) => idx !== safeActiveIndex).slice(0, 4);

  return (
    <section
      data-display-mode="individual"
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-center overflow-hidden border-b border-[#172C49]/15 bg-[#E8DCC5]"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Subtle editorial radial depth over 60% Beige canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_40%,rgba(255,255,255,0.38),transparent_60%)]"
      />

      <div className="atelier-container relative py-8 md:py-12">
        {/* Top Editorial Lookbook Bar */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#172C49]/15 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#172C49] px-3 py-0.5 font-mono text-[11px] font-semibold text-[#F2C52C]">
                {String(safeActiveIndex + 1).padStart(2, "0")} /{" "}
                {String(products.length).padStart(2, "0")}
              </span>
              <p className="text-xs font-semibold tracking-[0.22em] text-[#172C49]/75 uppercase">
                {t("heroEyebrow")}
              </p>
            </div>
            <h1
              className={`text-3xl font-bold tracking-tight text-[#172C49] sm:text-5xl ${
                isRtl ? "leading-[1.3]" : "leading-[1.05]"
              }`}
            >
              {t("heroTitle")}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {products.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onPress={() => setIsAutoPlaying((v) => !v)}
                aria-label={
                  isAutoPlaying ? lookbookT("pause") : lookbookT("play")
                }
                className="gap-1.5 rounded-full border-[#172C49]/25 bg-[#EFE6D5] text-xs font-semibold text-[#172C49]"
              >
                {isAutoPlaying && !prefersReducedMotion ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isAutoPlaying && !prefersReducedMotion
                    ? lookbookT("pause")
                    : lookbookT("play")}
                </span>
              </Button>
            )}
            <Link
              href="/shop"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#172C49] px-5 text-xs font-semibold text-[#E8DCC5] transition-opacity hover:opacity-90"
            >
              <span>{t("shopCollection")}</span>
              <ArrowIcon className="h-3.5 w-3.5 text-[#F2C52C]" />
            </Link>
          </div>
        </div>

        {/* Full-Screen Individual Look Stage + Navy/Beige Details Panel */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Layered Individual Look Stage (60% Beige Stage) */}
          <div className="lg:col-span-7">
            <div
              role="region"
              aria-label={lookbookT("stageLabel")}
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className="relative flex h-[340px] touch-pan-y select-none items-center justify-center overflow-hidden rounded-3xl border border-[#172C49]/15 bg-[#DFD1B7]/65 outline-none sm:h-[440px] lg:h-[520px]"
            >
              {products.map((prod, idx) => {
                const offset = getCircularOffset(
                  idx,
                  safeActiveIndex,
                  products.length
                );
                const absOffset = Math.abs(offset);
                const isVisible = absOffset <= 2;
                if (!isVisible) return null;

                const isCenter = offset === 0;
                const prodColorIdx = selectedColorByProduct[prod.id] ?? 0;
                const prodColor = prod.colors[prodColorIdx];
                const prodImages = resolveColorImages(prod, prodColor);
                const imgSrc = prodImages[0] || prod.images[0] || "";

                const dirSign = isRtl ? -1 : 1;
                const translateX = offset * dirSign * 42;
                const scale =
                  absOffset === 0 ? 1 : absOffset === 1 ? 0.78 : 0.6;
                const opacity =
                  absOffset === 0 ? 1 : absOffset === 1 ? 0.72 : 0.35;
                const blurPx =
                  prefersReducedMotion || absOffset === 0
                    ? 0
                    : absOffset === 1
                      ? 1.5
                      : 3;
                const zIndex = 30 - absOffset * 10;

                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      if (didDrag.current) return;
                      setActiveIndex(idx);
                    }}
                    aria-label={pickLocale(prod.name, locale)}
                    aria-pressed={isCenter}
                    style={{
                      transform: `translate3d(${translateX}%, 0, 0) scale(${scale})`,
                      opacity,
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : "none",
                      zIndex,
                      transition: prefersReducedMotion
                        ? "none"
                        : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease, filter 400ms ease",
                    }}
                    className={`absolute flex aspect-square w-[68%] max-w-[380px] items-center justify-center overflow-hidden rounded-3xl border bg-[#EFE6D5] sm:w-[58%] ${
                      isCenter
                        ? "border-[#172C49]/25 shadow-xl ring-2 ring-[#F2C52C]/70 cursor-grab active:cursor-grabbing"
                        : "border-[#172C49]/15 cursor-pointer hover:opacity-90"
                    }`}
                  >
                    {imgSrc ? (
                      <Image
                        src={imgSrc}
                        alt={pickLocale(prod.name, locale)}
                        fill
                        priority={isCenter}
                        sizes="(max-width: 768px) 70vw, 400px"
                        className="pointer-events-none object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold tracking-widest text-[#172C49] uppercase">
                        ZUZZ
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Prev / Next Navigation Buttons */}
              {products.length > 1 && (
                <>
                  <Button
                    isIconOnly
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={lookbookT("previous")}
                    onPress={goPrev}
                    className="absolute start-3 top-1/2 z-40 -translate-y-1/2 rounded-full border-[#172C49]/25 bg-[#172C49] text-[#E8DCC5] shadow-md"
                  >
                    {isRtl ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronLeft className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    isIconOnly
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={lookbookT("next")}
                    onPress={goNext}
                    className="absolute end-3 top-1/2 z-40 -translate-y-1/2 rounded-full border-[#172C49]/25 bg-[#172C49] text-[#E8DCC5] shadow-md"
                  >
                    {isRtl ? (
                      <ChevronLeft className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </>
              )}

              {/* Bottom Dots */}
              {products.length > 1 && (
                <div className="absolute inset-x-0 bottom-3 z-40 flex items-center justify-center gap-1.5">
                  {products.map((prod, idx) => (
                    <button
                      key={prod.id}
                      type="button"
                      aria-label={`${idx + 1}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeActiveIndex
                          ? "w-7 bg-[#F2C52C] ring-1 ring-[#172C49]"
                          : "w-2 bg-[#172C49]/30 hover:bg-[#172C49]/60"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {products.length > 1 && (
              <p className="mt-2.5 text-center text-[11px] font-medium text-[#172C49]/75">
                {lookbookT("interactionHint")}
              </p>
            )}
          </div>

          {/* 30% Navy Structural Details Panel with 10% Yellow Highlights & CTA */}
          <div className="rounded-3xl bg-[#172C49] p-6 text-[#E8DCC5] shadow-lg lg:col-span-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#E8DCC5]/75">
                  {productT("sku")}: {displaySku}
                </span>
                {isOutOfStock ? (
                  <Chip color="danger" variant="soft" size="sm">
                    <Chip.Label>{productT("outOfStock")}</Chip.Label>
                  </Chip>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-[#E8DCC5]/15 px-2.5 py-0.5 text-xs font-medium text-[#F2C52C]">
                    {productT("availableStock", { count: currentStock })}
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#E8DCC5]">
                  {pickLocale(activeProduct.name, locale)}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-sm text-[#E8DCC5]/80">
                  {pickLocale(activeProduct.description, locale)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold text-[#F2C52C]">
                  {formatPrice(effectivePrice, locale, currency)}
                </span>
                {discountPercent && (
                  <>
                    <span className="text-sm text-[#E8DCC5]/60 line-through">
                      {formatPrice(activeProduct.price, locale, currency)}
                    </span>
                    <span className="rounded-full bg-[#F2C52C] px-2.5 py-0.5 text-[11px] font-bold text-[#172C49]">
                      {shopT("saleBadge", { percent: discountPercent })}
                    </span>
                  </>
                )}
              </div>

              <Separator className="bg-[#E8DCC5]/15" />

              {/* Real Color Variants */}
              {activeProduct.colors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold tracking-wider text-[#E8DCC5]/75 uppercase">
                      {productT("selectColor")}
                    </span>
                    <span className="font-semibold text-[#F2C52C]">
                      {activeColor ? pickLocale(activeColor.name, locale) : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeProduct.colors.map((color, cIdx) => {
                      const isSelected = selectedColorIndex === cIdx;
                      return (
                        <button
                          key={`${color.hex}-${cIdx}`}
                          type="button"
                          onClick={() =>
                            handleSelectColor(activeProduct.id, cIdx)
                          }
                          aria-label={pickLocale(color.name, locale)}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                            isSelected
                              ? "border-[#F2C52C] ring-2 ring-[#F2C52C] ring-offset-2 ring-offset-[#172C49]"
                              : "border-[#E8DCC5]/35"
                          }`}
                          style={{ backgroundColor: color.hex }}
                        >
                          {isSelected && (
                            <Check className="h-3 w-3 text-[#172C49] drop-shadow" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Real EU Sizes (41-45) */}
              {availableSizes.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold tracking-wider text-[#E8DCC5]/75 uppercase">
                    {productT("selectSize")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {availableSizes.map((size) => {
                      const sizeStock = getSizeStock(
                        activeProduct,
                        size,
                        selectedColorIndex
                      );
                      const unavailable = sizeStock <= 0;
                      const isSelected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={unavailable}
                          onClick={() =>
                            setSelectedSizeByProduct((prev) => ({
                              ...prev,
                              [activeProduct.id]: size,
                            }))
                          }
                          className={`min-w-14 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                            unavailable
                              ? "cursor-not-allowed border-[#E8DCC5]/15 text-[#E8DCC5]/35 line-through"
                              : isSelected
                                ? "border-[#F2C52C] bg-[#F2C52C] text-[#172C49]"
                                : "border-[#E8DCC5]/30 text-[#E8DCC5] hover:border-[#F2C52C]"
                          }`}
                        >
                          EU {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Primary 10% Yellow CTA + Full Details */}
              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <Button
                  type="button"
                  size="lg"
                  fullWidth
                  isDisabled={isOutOfStock}
                  onPress={handleAddToBag}
                  className="gap-2 rounded-full bg-[#F2C52C] font-bold text-[#172C49] hover:opacity-95"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {isOutOfStock
                      ? productT("outOfStock")
                      : productT("addToBag")}
                  </span>
                </Button>
                <Link
                  href={`/products/${activeProduct.slug}`}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#E8DCC5]/30 px-6 text-sm font-medium text-[#E8DCC5] transition-colors hover:border-[#F2C52C] hover:text-[#F2C52C]"
                >
                  {lookbookT("viewDetails")}
                </Link>
              </div>

              {/* Related Looks Switcher (only shown when > 1 real product exists) */}
              {relatedLooks.length > 0 && (
                <div className="border-t border-[#E8DCC5]/15 pt-3">
                  <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#E8DCC5]/70 uppercase">
                    {lookbookT("relatedLooks")}
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {relatedLooks.map((rel) => {
                      const relIdx = products.findIndex((p) => p.id === rel.id);
                      const thumb = rel.images[0] || "";
                      return (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => relIdx >= 0 && setActiveIndex(relIdx)}
                          title={pickLocale(rel.name, locale)}
                          className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E8DCC5]/25 bg-[#E8DCC5] transition-all hover:border-[#F2C52C]"
                        >
                          {thumb ? (
                            <Image
                              src={thumb}
                              alt={pickLocale(rel.name, locale)}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="text-[9px] font-bold text-[#172C49]">
                              ZUZZ
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
