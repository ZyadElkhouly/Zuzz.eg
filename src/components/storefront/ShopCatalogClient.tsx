"use client";

import { useCallback, useState } from "react";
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

interface ShopCatalogClientProps {
  initialProducts: ProductDTO[];
  initialTotal: number;
  initialTotalPages: number;
  categories: CategoryDTO[];
  initialCategory?: string;
  currency: string;
}

export function ShopCatalogClient({
  initialProducts,
  initialTotal,
  initialTotalPages,
  categories,
  initialCategory = "all",
  currency,
}: ShopCatalogClientProps) {
  const t = useTranslations("shop");
  const locale = useLocale() as Locale;

  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "newest" | "featured" | "price-asc" | "price-desc"
  >("newest");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (
      targetPage: number,
      overrides?: {
        q?: string;
        category?: string;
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
      const minVal = overrides?.minPrice ?? minPrice;
      const maxVal = overrides?.maxPrice ?? maxPrice;
      const stockVal = overrides?.inStock ?? inStockOnly;
      const sortVal = overrides?.sort ?? sortBy;

      try {
        const params = new URLSearchParams();
        if (qVal.trim()) params.set("q", qVal.trim());
        if (catVal && catVal !== "all") {
          params.set("category", catVal);
        }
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
    [searchQuery, selectedCategory, minPrice, maxPrice, inStockOnly, sortBy, t]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSortBy("newest");
    fetchProducts(1, {
      q: "",
      category: "all",
      minPrice: "",
      maxPrice: "",
      inStock: false,
      sort: "newest",
    });
  };

  return (
    <div className="atelier-container py-10 md:py-14">
      <div className="mb-8 border-b border-[var(--border-hairline)] pb-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      {/* Filters Toolbar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-8 grid gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 md:grid-cols-12 md:items-end"
      >
        <div className="space-y-1.5 md:col-span-4">
          <Label className="text-xs font-medium text-[var(--ink-muted)]">
            {t("searchPlaceholder")}
          </Label>
          <div className="relative flex items-center gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              fullWidth
            />
            <Button isIconOnly type="submit" variant="primary" aria-label="Search">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-3">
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

        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-medium text-[var(--ink-muted)]">
            {t("sortLabel")}
          </Label>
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

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-3 md:col-span-12">
          <div className="flex items-center gap-4">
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3"
            >
              <Skeleton className="aspect-[3/4] w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-4 w-1/3 rounded" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        /* Empty State */
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 text-center">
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
