"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  Alert,
  Button,
  EmptyState,
  Input,
  Label,
  ListBox,
  Select,
  Skeleton,
  Switch,
} from "@heroui/react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { pickLocale } from "@/lib/utils/format";
import type { CategoryDTO, Locale, ProductDTO } from "@/lib/types/storefront";

const EU_SNEAKER_SIZES = ["41", "42", "43", "44", "45"];

interface ShopCatalogClientProps {
  initialProducts: ProductDTO[];
  initialTotal: number;
  initialTotalPages: number;
  categories: CategoryDTO[];
  initialCategory?: string;
  initialQuery?: string;
  initialSort?: "newest" | "featured" | "price-asc" | "price-desc";
  initialSize?: string;
  initialColor?: string;
  initialInStock?: boolean;
  currency: string;
}

export function ShopCatalogClient({
  initialProducts,
  initialTotal,
  initialTotalPages,
  categories,
  initialCategory = "all",
  initialQuery = "",
  initialSort = "newest",
  initialSize = "all",
  initialColor = "all",
  initialInStock = false,
  currency,
}: ShopCatalogClientProps) {
  const t = useTranslations("shop");
  const locale = useLocale() as Locale;

  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSize, setSelectedSize] = useState(initialSize);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(initialInStock);
  const [sortBy, setSortBy] = useState<
    "newest" | "featured" | "price-asc" | "price-desc"
  >(initialSort);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  const fetchProducts = useCallback(
    async (
      targetPage: number,
      overrides?: {
        q?: string;
        category?: string;
        size?: string;
        color?: string;
        minPrice?: string;
        maxPrice?: string;
        inStock?: boolean;
        sort?: "newest" | "featured" | "price-asc" | "price-desc";
      }
    ) => {
      setIsLoading(true);
      setError(null);

      const qVal = overrides?.q ?? searchQuery;
      const catVal = overrides?.category ?? selectedCategory;
      const sizeVal = overrides?.size ?? selectedSize;
      const colorVal = overrides?.color ?? selectedColor;
      const minVal = overrides?.minPrice ?? minPrice;
      const maxVal = overrides?.maxPrice ?? maxPrice;
      const stockVal = overrides?.inStock ?? inStockOnly;
      const sortVal = overrides?.sort ?? sortBy;

      try {
        const params = new URLSearchParams();
        if (qVal.trim()) params.set("q", qVal.trim());
        if (catVal && catVal !== "all") params.set("category", catVal);
        if (sizeVal && sizeVal !== "all") params.set("size", sizeVal);
        if (colorVal && colorVal !== "all") params.set("color", colorVal);
        if (minVal.trim()) params.set("minPrice", minVal.trim());
        if (maxVal.trim()) params.set("maxPrice", maxVal.trim());
        if (stockVal) params.set("inStock", "true");
        params.set("sort", sortVal);
        params.set("page", String(targetPage));
        params.set("limit", "12");

        const res = await fetch(`/api/products?${params.toString()}`);
        if (!res.ok) {
          throw new Error("Failed to fetch");
        }
        const data = await res.json();
        setProducts(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setPage(data.page ?? targetPage);
      } catch {
        setError(t("errorDescription"));
      } finally {
        setIsLoading(false);
      }
    },
    [
      searchQuery,
      selectedCategory,
      selectedSize,
      selectedColor,
      minPrice,
      maxPrice,
      inStockOnly,
      sortBy,
      t,
    ]
  );

  // Debounced live search when typing
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchProducts(1, { q: searchQuery });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedSize("all");
    setSelectedColor("all");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSortBy("newest");
    fetchProducts(1, {
      q: "",
      category: "all",
      size: "all",
      color: "all",
      minPrice: "",
      maxPrice: "",
      inStock: false,
      sort: "newest",
    });
  };

  const colorOptions = Array.from(
    new Map(
      initialProducts
        .flatMap((p) => p.colors)
        .map((c) => [c.name.en.toLowerCase(), c])
    ).values()
  );

  return (
    <div className="atelier-container py-10 md:py-14">
      <div className="mb-8 border-b border-[var(--border-hairline)] pb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      {/* Search & Filters Toolbar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-8 space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-white p-4 md:p-5"
      >
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          {/* Prominent Search Input */}
          <div className="space-y-1.5 md:col-span-5">
            <Label className="text-xs font-medium text-[var(--ink-muted)]">
              {t("searchLabel")}
            </Label>
            <div className="relative flex items-center gap-2">
              <div className="relative w-full">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  fullWidth
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label={t("clearSearch")}
                    onClick={() => {
                      setSearchQuery("");
                      fetchProducts(1, { q: "" });
                    }}
                    className="absolute inset-y-0 end-2.5 flex items-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button isIconOnly type="submit" variant="primary" aria-label="Search">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5 md:col-span-2">
            <Label className="text-xs font-medium text-[var(--ink-muted)]">
              {t("categoryLabel")}
            </Label>
            <Select
              selectedKey={selectedCategory}
              onSelectionChange={(key) => {
                if (key) {
                  const next = String(key);
                  setSelectedCategory(next);
                  fetchProducts(1, { category: next });
                }
              }}
              fullWidth
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="all" textValue={t("allCategories")}>
                    {t("allCategories")}
                  </ListBox.Item>
                  {categories.map((cat) => (
                    <ListBox.Item
                      key={cat.slug}
                      id={cat.slug}
                      textValue={pickLocale(cat.name, locale)}
                    >
                      {pickLocale(cat.name, locale)}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          {/* Size EU 41-45 */}
          <div className="space-y-1.5 md:col-span-2">
            <Label className="text-xs font-medium text-[var(--ink-muted)]">
              {t("sizeLabel")}
            </Label>
            <Select
              selectedKey={selectedSize}
              onSelectionChange={(key) => {
                if (key) {
                  const next = String(key);
                  setSelectedSize(next);
                  fetchProducts(1, { size: next });
                }
              }}
              fullWidth
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="all" textValue={t("allSizes")}>
                    {t("allSizes")}
                  </ListBox.Item>
                  {EU_SNEAKER_SIZES.map((sz) => (
                    <ListBox.Item key={sz} id={sz} textValue={`EU ${sz}`}>
                      EU {sz}
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          {/* Price Range */}
          <div className="space-y-1.5 md:col-span-3">
            <Label className="text-xs font-medium text-[var(--ink-muted)]">
              {t("priceRange")}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={t("minPrice")}
                fullWidth
              />
              <Input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={t("maxPrice")}
                fullWidth
              />
              <Button type="submit" variant="outline" size="sm">
                {t("applyFilters")}
              </Button>
            </div>
          </div>
        </div>

        {/* Second Filter Row: Color, Sort, In-Stock, Results Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
          <div className="flex flex-wrap items-center gap-4">
            {colorOptions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  {t("colorLabel")}:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedColor("all");
                    fetchProducts(1, { color: "all" });
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    selectedColor === "all"
                      ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white"
                      : "border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-black"
                  }`}
                >
                  {t("allColors")}
                </button>
                {colorOptions.map((c) => {
                  const key = c.name.en;
                  const active = selectedColor.toLowerCase() === key.toLowerCase();
                  return (
                    <button
                      key={key}
                      type="button"
                      title={pickLocale(c.name, locale)}
                      onClick={() => {
                        setSelectedColor(key);
                        fetchProducts(1, { color: key });
                      }}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white"
                          : "border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-black"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{pickLocale(c.name, locale)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <Switch
              isSelected={inStockOnly}
              onChange={(checked) => {
                setInStockOnly(checked);
                fetchProducts(1, { inStock: checked });
              }}
              size="sm"
            >
              <span className="text-xs font-medium text-[var(--ink-primary)]">
                {t("inStockOnly")}
              </span>
            </Switch>

            <span className="text-xs text-[var(--ink-muted)]">
              {t("resultsCount", { count: total })}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-44">
              <Select
                selectedKey={sortBy}
                onSelectionChange={(key) => {
                  if (key) {
                    const next = String(key) as
                      | "newest"
                      | "featured"
                      | "price-asc"
                      | "price-desc";
                    setSortBy(next);
                    fetchProducts(1, { sort: next });
                  }
                }}
                fullWidth
              >
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="newest" textValue={t("sortNewest")}>
                      {t("sortNewest")}
                    </ListBox.Item>
                    <ListBox.Item id="featured" textValue={t("sortFeatured")}>
                      {t("sortFeatured")}
                    </ListBox.Item>
                    <ListBox.Item id="price-asc" textValue={t("sortPriceAsc")}>
                      {t("sortPriceAsc")}
                    </ListBox.Item>
                    <ListBox.Item id="price-desc" textValue={t("sortPriceDesc")}>
                      {t("sortPriceDesc")}
                    </ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onPress={handleClearFilters}
              className="gap-1.5 text-xs"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t("clearFilters")}</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Error State */}
      {error && (
        <Alert status="danger" className="mb-8">
          <Alert.Content>
            <Alert.Title>{t("errorTitle")}</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-white p-3"
            >
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-4 w-1/3 rounded" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        /* Empty State */
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-white py-20 text-center">
          <SlidersHorizontal className="mx-auto mb-3 h-8 w-8 text-[var(--ink-muted)]" />
          <p className="text-lg font-medium">{t("emptyTitle")}</p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t("emptyDescription")}
          </p>
          <Button
            variant="primary"
            className="mt-6"
            onPress={handleClearFilters}
          >
            {t("clearFilters")}
          </Button>
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={currency}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="sm"
                isDisabled={page <= 1}
                onPress={() => fetchProducts(page - 1)}
              >
                {t("previous")}
              </Button>
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                {t("pageOf", { page, total: totalPages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                isDisabled={page >= totalPages}
                onPress={() => fetchProducts(page + 1)}
              >
                {t("next")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
