"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Plus, Search, Trash2, Upload, X } from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Drawer,
  EmptyState,
  Input,
  Label,
  ListBox,
  Select,
  Switch,
  TextArea,
  toast,
} from "@heroui/react";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

function moveArrayItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export interface AdminProductRow {
  id: string;
  name: { en: string; ar: string };
  slug: string;
  description: { en: string; ar: string };
  sku: string;
  price: number;
  discountPrice: number | null;
  costPrice: number;
  shippingPrice?: number | null;
  images: string[];
  videos?: string[];
  categoryId: string;
  categoryName: { en: string; ar: string };
  sizes: string[];
  colors: Array<{ name: { en: string; ar: string }; hex: string; images?: string[] }>;
  variants?: Array<{
    id: string;
    sku: string;
    color: string;
    colorHex?: string;
    size: string;
    stockQuantity: number;
    soldQuantity?: number;
  }>;
  customOptions?: Array<{
    id: string;
    name: { en: string; ar: string };
    required: boolean;
    choices: Array<{
      id: string;
      label: { en: string; ar: string };
      extraPrice: number;
    }>;
  }>;
  stockQuantity: number;
  isActive: boolean;
  isArchived: boolean;
  isFeatured: boolean;
}

export interface AdminCategoryRow {
  id: string;
  name: { en: string; ar: string };
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

export function AdminProductsClient({
  initialProducts,
  initialTotalPages,
  initialCategories,
  currency,
}: {
  initialProducts: AdminProductRow[];
  initialTotalPages: number;
  initialCategories: AdminCategoryRow[];
  currency: string;
}) {
  const t = useTranslations("admin.products");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Product Form Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategories[0]?.id || "");
  const [price, setPrice] = useState("0");
  const [discountPrice, setDiscountPrice] = useState("");
  const [costPrice, setCostPrice] = useState("0");
  const [shippingPrice, setShippingPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [sizesStr, setSizesStr] = useState("S, M, L, XL");
  const [imagesList, setImagesList] = useState<string[]>([]);
  const [imageUrlsInput, setImageUrlsInput] = useState("");
  const [videosInput, setVideosInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [colorsList, setColorsList] = useState<
    Array<{
      nameEn: string;
      nameAr: string;
      hex: string;
      images: string[];
      imageUrlsText: string;
    }>
  >([{ nameEn: "Black", nameAr: "أسود", hex: "#141414", images: [], imageUrlsText: "" }]);
  const [variantStockMap, setVariantStockMap] = useState<
    Record<string, { id: string; sku: string; stockQuantity: string; soldQuantity: number }>
  >({});
  const [customOptions, setCustomOptions] = useState<
    Array<{
      id: string;
      nameEn: string;
      nameAr: string;
      required: boolean;
      choices: Array<{
        id: string;
        labelEn: string;
        labelAr: string;
        extraPrice: string;
      }>;
    }>
  >([]);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Category Drawer
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameAr, setCatNameAr] = useState("");
  const [catSlug, setCatSlug] = useState("");

  const fetchProducts = useCallback(
    async (targetPage: number, nextStatus?: string) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          status: nextStatus ?? statusFilter,
        });
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`/api/admin/products?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setProducts(data.items ?? []);
        setPage(data.page ?? targetPage);
        setTotalPages(data.totalPages ?? 1);
        setSelectedIds([]);
      } catch {
        toast.danger(commonT("error"));
      } finally {
        setIsLoading(false);
      }
    },
    [q, statusFilter, commonT]
  );

  const openCreateDrawer = () => {
    setEditingId(null);
    setNameEn("");
    setNameAr("");
    setDescEn("");
    setDescAr("");
    setSlug("");
    setSlugEdited(false);
    setSku("");
    setCategoryId(categories[0]?.id || "");
    setPrice("0");
    setDiscountPrice("");
    setCostPrice("0");
    setShippingPrice("");
    setStockQuantity("10");
    setSizesStr("41, 42, 43, 44, 45");
    setImagesList([]);
    setImageUrlsInput("");
    setVideosInput("");
    setColorsList([
      { nameEn: "Black", nameAr: "أسود", hex: "#141414", images: [], imageUrlsText: "" },
    ]);
    setVariantStockMap({});
    setCustomOptions([]);
    setIsActive(true);
    setIsFeatured(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (p: AdminProductRow) => {
    setEditingId(p.id);
    setNameEn(p.name.en);
    setNameAr(p.name.ar);
    setDescEn(p.description.en);
    setDescAr(p.description.ar);
    setSlug(p.slug);
    setSlugEdited(true);
    setSku(p.sku);
    setCategoryId(p.categoryId || categories[0]?.id || "");
    setPrice(String(p.price));
    setDiscountPrice(p.discountPrice ? String(p.discountPrice) : "");
    setCostPrice(String(p.costPrice ?? 0));
    setShippingPrice(
      typeof p.shippingPrice === "number" ? String(p.shippingPrice) : ""
    );
    setStockQuantity(String(p.stockQuantity));
    setSizesStr(p.sizes.length > 0 ? p.sizes.join(", ") : "41, 42, 43, 44, 45");
    setImagesList(p.images || []);
    setImageUrlsInput("");
    setVideosInput((p.videos || []).join("\n"));
    setColorsList(
      p.colors.length > 0
        ? p.colors.map((c) => ({
            nameEn: c.name.en,
            nameAr: c.name.ar,
            hex: c.hex,
            images: c.images || [],
            imageUrlsText: (c.images || []).join("\n"),
          }))
        : [{ nameEn: "Black", nameAr: "أسود", hex: "#141414", images: [], imageUrlsText: "" }]
    );
    const vMap: Record<
      string,
      { id: string; sku: string; stockQuantity: string; soldQuantity: number }
    > = {};
    for (const v of p.variants || []) {
      const key = `${v.color.toLowerCase()}__${v.size}`;
      vMap[key] = {
        id: v.id,
        sku: v.sku,
        stockQuantity: String(v.stockQuantity ?? 0),
        soldQuantity: v.soldQuantity ?? 0,
      };
    }
    setVariantStockMap(vMap);
    setCustomOptions(
      (p.customOptions || []).map((g) => ({
        id: g.id,
        nameEn: g.name.en,
        nameAr: g.name.ar,
        required: g.required,
        choices: g.choices.map((ch) => ({
          id: ch.id,
          labelEn: ch.label.en,
          labelAr: ch.label.ar,
          extraPrice: String(ch.extraPrice ?? 0),
        })),
      }))
    );
    setIsActive(p.isActive);
    setIsFeatured(p.isFeatured);
    setDrawerOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const colors = colorsList
        .filter((c) => c.nameEn.trim() || c.nameAr.trim())
        .map((c) => {
          const parsedColorImages = Array.from(
            new Set(
              c.imageUrlsText
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean)
            )
          );
          return {
            nameEn: c.nameEn.trim() || "Default",
            nameAr: c.nameAr.trim() || c.nameEn.trim() || "افتراضي",
            hex: c.hex.trim() || "#141414",
            images: parsedColorImages,
          };
        });

      const parsedSizes = sizesStr
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const baseSkuPrefix = (sku.trim() || slug.trim() || "SNK")
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, "");

      const variants = colors.flatMap((c) =>
        parsedSizes.map((sz) => {
          const key = `${c.nameEn.toLowerCase()}__${sz}`;
          const existing = variantStockMap[key];
          const colorSlug = c.nameEn
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, "")
            .slice(0, 6) || "CLR";
          return {
            id: existing?.id || `${colorSlug.toLowerCase()}-${sz}`,
            sku: existing?.sku || `${baseSkuPrefix}-${colorSlug}-${sz}`,
            color: c.nameEn,
            colorHex: c.hex,
            size: sz,
            stockQuantity: Number(existing?.stockQuantity ?? stockQuantity ?? 0),
            soldQuantity: existing?.soldQuantity ?? 0,
          };
        })
      );

      const totalVariantStock =
        variants.length > 0
          ? variants.reduce((sum, v) => sum + v.stockQuantity, 0)
          : Number(stockQuantity || 0);

      const extraUrls = imageUrlsInput
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const allImages = Array.from(new Set([...imagesList, ...extraUrls]));

      const payload = {
        nameEn,
        nameAr,
        descriptionEn: descEn,
        descriptionAr: descAr,
        slug,
        sku,
        categoryId,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        costPrice: Number(costPrice || 0),
        shippingPrice: shippingPrice.trim() ? Number(shippingPrice) : null,
        stockQuantity: totalVariantStock,
        sizes: parsedSizes,
        images: allImages,
        videos: videosInput
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        colors,
        variants,
        customOptions: customOptions.map((g) => ({
          id: g.id,
          nameEn: g.nameEn.trim() || "Option",
          nameAr: g.nameAr.trim() || "خيار",
          required: g.required,
          choices: g.choices.map((ch) => ({
            id: ch.id,
            labelEn: ch.labelEn.trim() || "Choice",
            labelAr: ch.labelAr.trim() || "قيمة",
            extraPrice: Number(ch.extraPrice || 0),
          })),
        })),
        isActive,
        isFeatured,
      };

      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(t("savedSuccess"));
      setDrawerOpen(false);
      fetchProducts(page);
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleBulkAction = async (
    action: "activate" | "deactivate" | "archive"
  ) => {
    if (selectedIds.length === 0) return;
    await fetch("/api/admin/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, action }),
    });
    fetchProducts(page);
  };

  const handleArchiveProduct = async (id: string) => {
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    fetchProducts(page);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameEn: catNameEn,
        nameAr: catNameAr,
        slug: catSlug,
      }),
    });
    if (res.ok) {
      setCatNameEn("");
      setCatNameAr("");
      setCatSlug("");
      const catRes = await fetch("/api/admin/categories");
      const catData = await catRes.json();
      setCategories(catData.categories ?? []);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t("subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onPress={() => setCatDrawerOpen(true)}>
            {t("manageCategories")}
          </Button>
          <Button variant="primary" onPress={openCreateDrawer} className="gap-2">
            <Plus className="h-4 w-4" />
            <span>{t("addProduct")}</span>
          </Button>
        </div>
      </div>

      {/* Filters & Bulk */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchProducts(1);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="max-w-xs"
          />
          <Button isIconOnly type="submit" variant="primary" aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "active", "inactive", "archived"] as const).map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? "primary" : "outline"}
              onPress={() => {
                setStatusFilter(st);
                fetchProducts(1, st);
              }}
            >
              {t(st)}
            </Button>
          ))}
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
          <span className="font-semibold">
            {t("selectedCount", { count: selectedIds.length })}
          </span>
          <Button
            size="sm"
            variant="outline"
            onPress={() => handleBulkAction("activate")}
          >
            {t("bulkActivate")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onPress={() => handleBulkAction("deactivate")}
          >
            {t("bulkDeactivate")}
          </Button>
          <Button
            size="sm"
            variant="danger-soft"
            onPress={() => handleBulkAction("archive")}
          >
            {t("bulkArchive")}
          </Button>
        </div>
      )}

      {/* Table */}
      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-[var(--ink-muted)]">
            {commonT("loading")}
          </p>
        ) : products.length === 0 ? (
          <EmptyState className="py-12 text-center">
            <p className="text-sm text-[var(--ink-muted)]">
              {commonT("empty")}
            </p>
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start" />
                  <th className="px-4 py-3 text-start">{t("sku")}</th>
                  <th className="px-4 py-3 text-start">{t("category")}</th>
                  <th className="px-4 py-3 text-start">{t("price")}</th>
                  <th className="px-4 py-3 text-start">{t("costPrice")}</th>
                  <th className="px-4 py-3 text-start">{t("stock")}</th>
                  <th className="px-4 py-3 text-end" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3">
                      <Checkbox
                        isSelected={selectedIds.includes(p.id)}
                        onChange={(checked) =>
                          setSelectedIds((prev) =>
                            checked
                              ? [...prev, p.id]
                              : prev.filter((id) => id !== p.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{pickLocale(p.name, locale)}</p>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {p.sku}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {pickLocale(p.categoryName, locale)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatPrice(p.price, locale, currency)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                      {formatPrice(p.costPrice, locale, currency)}
                    </td>
                    <td className="px-4 py-3">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={p.stockQuantity <= 5 ? "warning" : "success"}
                      >
                        <Chip.Label>{p.stockQuantity}</Chip.Label>
                      </Chip>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onPress={() => openEditDrawer(p)}
                        >
                          {t("editProduct")}
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          onPress={() => handleArchiveProduct(p.id)}
                          aria-label={t("archive")}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            size="sm"
            variant="outline"
            isDisabled={page <= 1}
            onPress={() => fetchProducts(page - 1)}
          >
            {commonT("previous")}
          </Button>
          <span className="text-xs text-[var(--ink-muted)]">
            {page} / {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            isDisabled={page >= totalPages}
            onPress={() => fetchProducts(page + 1)}
          >
            {commonT("next")}
          </Button>
        </div>
      )}

      {/* Product Form Drawer */}
      <Drawer.Root isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="flex h-full w-full max-w-xl flex-col bg-[var(--bg-canvas)] p-6">
              <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <Drawer.Heading className="text-lg font-semibold">
                  {editingId ? t("editProduct") : t("addProduct")}
                </Drawer.Heading>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => setDrawerOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </Drawer.Header>

              <form
                onSubmit={handleSaveProduct}
                className="flex flex-1 flex-col overflow-hidden"
              >
                <Drawer.Body className="flex-1 space-y-4 overflow-y-auto py-5 text-sm">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("nameEn")}</Label>
                      <Input
                        value={nameEn}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNameEn(val);
                          if (!slugEdited) {
                            setSlug(
                              val
                                .toLowerCase()
                                .trim()
                                .replace(/[^a-z0-9]+/g, "-")
                                .replace(/^-+|-+$/g, "")
                            );
                          }
                        }}
                        required
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("nameAr")}</Label>
                      <Input
                        value={nameAr}
                        onChange={(e) => setNameAr(e.target.value)}
                        required
                        fullWidth
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("slug")}</Label>
                      <Input
                        value={slug}
                        onChange={(e) => {
                          setSlugEdited(true);
                          setSlug(e.target.value);
                        }}
                        placeholder={t("slugAutoPlaceholder")}
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("sku")}</Label>
                      <Input
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder={t("skuAutoPlaceholder")}
                        fullWidth
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t("category")}</Label>
                    <Select
                      selectedKey={categoryId}
                      onSelectionChange={(k) => k && setCategoryId(String(k))}
                      fullWidth
                    >
                      <Select.Trigger>
                        <Select.Value />
                        <Select.Indicator />
                      </Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {categories.map((c) => (
                            <ListBox.Item
                              key={c.id}
                              id={c.id}
                              textValue={pickLocale(c.name, locale)}
                            >
                              {pickLocale(c.name, locale)}
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-5">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("price")}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("discountPrice")}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value)}
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("costPrice")}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={costPrice}
                        onChange={(e) => setCostPrice(e.target.value)}
                        required
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("shippingPrice")}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={shippingPrice}
                        onChange={(e) => setShippingPrice(e.target.value)}
                        placeholder="—"
                        fullWidth
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("stock")}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={stockQuantity}
                        onChange={(e) => setStockQuantity(e.target.value)}
                        required
                        fullWidth
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t("descEn")}</Label>
                    <TextArea
                      rows={2}
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                      required
                      fullWidth
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("descAr")}</Label>
                    <TextArea
                      rows={2}
                      value={descAr}
                      onChange={(e) => setDescAr(e.target.value)}
                      required
                      fullWidth
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t("sizes")}</Label>
                    <Input
                      value={sizesStr}
                      onChange={(e) => setSizesStr(e.target.value)}
                      fullWidth
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">{t("images")}</Label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:bg-black/5">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {isUploading ? t("uploading") : t("uploadImages")}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          disabled={isUploading}
                          onChange={async (e) => {
                            const files = e.target.files;
                            if (!files || files.length === 0) return;
                            setIsUploading(true);
                            try {
                              const fd = new FormData();
                              Array.from(files).forEach((f) =>
                                fd.append("files", f)
                              );
                              const res = await fetch("/api/admin/upload", {
                                method: "POST",
                                body: fd,
                              });
                              const data = await res.json();
                              if (!res.ok) {
                                toast.danger(data.error || commonT("error"));
                                return;
                              }
                              setImagesList((prev) => [
                                ...prev,
                                ...(data.urls || []),
                              ]);
                            } finally {
                              setIsUploading(false);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>

                    {imagesList.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {imagesList.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className="relative h-20 w-16 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-neutral-100"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-0.5 start-0.5 rounded bg-black/75 px-1 text-[9px] font-semibold text-white">
                              {idx + 1}
                            </span>
                            <button
                              type="button"
                              aria-label="Remove image"
                              onClick={() =>
                                setImagesList((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute top-0.5 end-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/75 text-[10px] text-white hover:bg-red-600"
                            >
                              ×
                            </button>
                            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/65 px-1 py-0.5 text-white">
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label="Move earlier"
                                onClick={() =>
                                  setImagesList((prev) =>
                                    moveArrayItem(prev, idx, idx - 1)
                                  )
                                }
                                className="disabled:opacity-30"
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === imagesList.length - 1}
                                aria-label="Move later"
                                onClick={() =>
                                  setImagesList((prev) =>
                                    moveArrayItem(prev, idx, idx + 1)
                                  )
                                }
                                className="disabled:opacity-30"
                              >
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <TextArea
                      rows={2}
                      value={imageUrlsInput}
                      onChange={(e) => setImageUrlsInput(e.target.value)}
                      placeholder={t("imageUrlsPlaceholder")}
                      fullWidth
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Videos (MP4 / MOV / WebM)</Label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm"
                          className="hidden"
                          onChange={async (e) => {
                            const files = e.target.files;
                            if (!files || files.length === 0) return;
                            const fd = new FormData();
                            Array.from(files).forEach((f) => fd.append("files", f));
                            const res = await fetch("/api/admin/upload", {
                              method: "POST",
                              body: fd,
                            });
                            const data = await res.json();
                            if (res.ok && Array.isArray(data.urls)) {
                              setVideosInput((prev) =>
                                [prev.trim(), ...data.urls].filter(Boolean).join("\n")
                              );
                            }
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                    <TextArea
                      rows={2}
                      value={videosInput}
                      onChange={(e) => setVideosInput(e.target.value)}
                      placeholder="/uploads/products/video.mp4"
                      fullWidth
                    />
                  </div>

                  <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        {t("colorsAndVariants")}
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onPress={() =>
                          setColorsList((prev) => [
                            ...prev,
                            {
                              nameEn: "",
                              nameAr: "",
                              hex: "#141414",
                              images: [],
                              imageUrlsText: "",
                            },
                          ])
                        }
                      >
                        + {t("addColor")}
                      </Button>
                    </div>

                    {colorsList.map((colorItem, cIdx) => {
                      const activeSizes = sizesStr
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean);
                      return (
                        <div
                          key={cIdx}
                          className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                        >
                          <div className="grid gap-2 sm:grid-cols-4">
                            <Input
                              value={colorItem.nameEn}
                              onChange={(e) =>
                                setColorsList((prev) =>
                                  prev.map((c, idx) =>
                                    idx === cIdx ? { ...c, nameEn: e.target.value } : c
                                  )
                                )
                              }
                              placeholder="Color (EN) e.g. Black"
                              fullWidth
                            />
                            <Input
                              value={colorItem.nameAr}
                              onChange={(e) =>
                                setColorsList((prev) =>
                                  prev.map((c, idx) =>
                                    idx === cIdx ? { ...c, nameAr: e.target.value } : c
                                  )
                                )
                              }
                              placeholder="اللون (AR) مثال: أسود"
                              fullWidth
                            />
                            <Input
                              value={colorItem.hex}
                              onChange={(e) =>
                                setColorsList((prev) =>
                                  prev.map((c, idx) =>
                                    idx === cIdx ? { ...c, hex: e.target.value } : c
                                  )
                                )
                              }
                              placeholder="#141414"
                              fullWidth
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-red-600"
                              isDisabled={colorsList.length <= 1}
                              onPress={() =>
                                setColorsList((prev) =>
                                  prev.filter((_, idx) => idx !== cIdx)
                                )
                              }
                            >
                              {commonT("cancel")}
                            </Button>
                          </div>

                          {/* Color-specific images */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <Label className="text-[11px] text-[var(--ink-muted)]">
                                {t("colorImages")}
                              </Label>
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-black/5">
                                <Upload className="h-3 w-3" />
                                <span>{t("uploadImages")}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={async (e) => {
                                    const files = e.target.files;
                                    if (!files || files.length === 0) return;
                                    const fd = new FormData();
                                    Array.from(files).forEach((f) => fd.append("files", f));
                                    const res = await fetch("/api/admin/upload", {
                                      method: "POST",
                                      body: fd,
                                    });
                                    const data = await res.json();
                                    if (res.ok && Array.isArray(data.urls)) {
                                      setColorsList((prev) =>
                                        prev.map((c, idx) => {
                                          if (idx !== cIdx) return c;
                                          const currentUrls = c.imageUrlsText
                                            .split("\n")
                                            .map((s) => s.trim())
                                            .filter(Boolean);
                                          const nextUrls = Array.from(
                                            new Set([...currentUrls, ...data.urls])
                                          );
                                          return {
                                            ...c,
                                            images: nextUrls,
                                            imageUrlsText: nextUrls.join("\n"),
                                          };
                                        })
                                      );
                                    }
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>
                            {colorItem.imageUrlsText
                              .split("\n")
                              .map((s) => s.trim())
                              .filter(Boolean).length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {colorItem.imageUrlsText
                                  .split("\n")
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                                  .map((imgUrl, imgIdx, arr) => (
                                    <div
                                      key={`${imgUrl}-${imgIdx}`}
                                      className="relative h-20 w-16 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={imgUrl}
                                        alt=""
                                        className="h-full w-full object-cover"
                                      />
                                      <span className="absolute top-0.5 start-0.5 rounded bg-black/75 px-1 text-[9px] font-semibold text-white">
                                        {imgIdx + 1}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label="Remove color image"
                                        onClick={() =>
                                          setColorsList((prev) =>
                                            prev.map((c, idx) => {
                                              if (idx !== cIdx) return c;
                                              const remaining = c.imageUrlsText
                                                .split("\n")
                                                .map((s) => s.trim())
                                                .filter(Boolean)
                                                .filter((_, i) => i !== imgIdx);
                                              return {
                                                ...c,
                                                images: remaining,
                                                imageUrlsText: remaining.join("\n"),
                                              };
                                            })
                                          )
                                        }
                                        className="absolute top-0.5 end-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-600"
                                      >
                                        <X className="h-2.5 w-2.5" />
                                      </button>
                                      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/65 px-1 py-0.5 text-white">
                                        <button
                                          type="button"
                                          disabled={imgIdx === 0}
                                          aria-label="Move earlier"
                                          onClick={() =>
                                            setColorsList((prev) =>
                                              prev.map((c, idx) => {
                                                if (idx !== cIdx) return c;
                                                const list = c.imageUrlsText
                                                  .split("\n")
                                                  .map((s) => s.trim())
                                                  .filter(Boolean);
                                                const reordered = moveArrayItem(
                                                  list,
                                                  imgIdx,
                                                  imgIdx - 1
                                                );
                                                return {
                                                  ...c,
                                                  images: reordered,
                                                  imageUrlsText: reordered.join("\n"),
                                                };
                                              })
                                            )
                                          }
                                          className="disabled:opacity-30"
                                        >
                                          <ChevronLeft className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={imgIdx === arr.length - 1}
                                          aria-label="Move later"
                                          onClick={() =>
                                            setColorsList((prev) =>
                                              prev.map((c, idx) => {
                                                if (idx !== cIdx) return c;
                                                const list = c.imageUrlsText
                                                  .split("\n")
                                                  .map((s) => s.trim())
                                                  .filter(Boolean);
                                                const reordered = moveArrayItem(
                                                  list,
                                                  imgIdx,
                                                  imgIdx + 1
                                                );
                                                return {
                                                  ...c,
                                                  images: reordered,
                                                  imageUrlsText: reordered.join("\n"),
                                                };
                                              })
                                            )
                                          }
                                          className="disabled:opacity-30"
                                        >
                                          <ChevronRight className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            )}
                            <TextArea
                              rows={2}
                              value={colorItem.imageUrlsText}
                              onChange={(e) =>
                                setColorsList((prev) =>
                                  prev.map((c, idx) =>
                                    idx === cIdx
                                      ? {
                                          ...c,
                                          imageUrlsText: e.target.value,
                                          images: e.target.value
                                            .split("\n")
                                            .map((s) => s.trim())
                                            .filter(Boolean),
                                        }
                                      : c
                                  )
                                )
                              }
                              placeholder={t("colorImagesPlaceholder")}
                              fullWidth
                            />
                          </div>

                          {/* Per-size stock grid for this color */}
                          {activeSizes.length > 0 && colorItem.nameEn.trim() && (
                            <div className="space-y-1.5">
                              <Label className="text-[11px] text-[var(--ink-muted)]">
                                {t("variantStockMatrix")}
                              </Label>
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                                {activeSizes.map((sz) => {
                                  const key = `${colorItem.nameEn.trim().toLowerCase()}__${sz}`;
                                  const val =
                                    variantStockMap[key]?.stockQuantity ??
                                    stockQuantity ??
                                    "0";
                                  return (
                                    <div
                                      key={sz}
                                      className="rounded-lg border border-[var(--border-hairline)] bg-white p-2"
                                    >
                                      <p className="mb-1 text-[11px] font-semibold">
                                        EU {sz}
                                      </p>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={val}
                                        onChange={(e) =>
                                          setVariantStockMap((prev) => ({
                                            ...prev,
                                            [key]: {
                                              id:
                                                prev[key]?.id ||
                                                `${colorItem.nameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, "")}-${sz}`,
                                              sku: prev[key]?.sku || "",
                                              stockQuantity: e.target.value,
                                              soldQuantity:
                                                prev[key]?.soldQuantity ?? 0,
                                            },
                                          }))
                                        }
                                        fullWidth
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Custom Options Builder */}
                  <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        {t("customOptions")}
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onPress={() =>
                          setCustomOptions((prev) => [
                            ...prev,
                            {
                              id: `opt-${Date.now()}-${prev.length}`,
                              nameEn: "",
                              nameAr: "",
                              required: false,
                              choices: [
                                {
                                  id: `ch-${Date.now()}-0`,
                                  labelEn: "",
                                  labelAr: "",
                                  extraPrice: "0",
                                },
                              ],
                            },
                          ])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t("addOptionGroup")}</span>
                      </Button>
                    </div>

                    {customOptions.map((group, gIdx) => (
                      <div
                        key={group.id}
                        className="space-y-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div className="grid gap-2 sm:grid-cols-12 sm:items-center">
                          <div className="sm:col-span-5">
                            <Input
                              value={group.nameEn}
                              onChange={(e) => {
                                const next = [...customOptions];
                                next[gIdx].nameEn = e.target.value;
                                setCustomOptions(next);
                              }}
                              placeholder={t("optionGroupEn")}
                              fullWidth
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <Input
                              value={group.nameAr}
                              onChange={(e) => {
                                const next = [...customOptions];
                                next[gIdx].nameAr = e.target.value;
                                setCustomOptions(next);
                              }}
                              placeholder={t("optionGroupAr")}
                              fullWidth
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2 sm:col-span-2">
                            <Checkbox
                              isSelected={group.required}
                              onChange={(c) => {
                                const next = [...customOptions];
                                next[gIdx].required = c;
                                setCustomOptions(next);
                              }}
                            >
                              <span className="text-[11px]">
                                {t("requiredOption")}
                              </span>
                            </Checkbox>
                            <Button
                              isIconOnly
                              type="button"
                              size="sm"
                              variant="ghost"
                              onPress={() =>
                                setCustomOptions((prev) =>
                                  prev.filter((_, i) => i !== gIdx)
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2 ps-2">
                          {group.choices.map((ch, cIdx) => (
                            <div
                              key={ch.id}
                              className="grid gap-2 sm:grid-cols-12 sm:items-center"
                            >
                              <div className="sm:col-span-4">
                                <Input
                                  value={ch.labelEn}
                                  onChange={(e) => {
                                    const next = [...customOptions];
                                    next[gIdx].choices[cIdx].labelEn =
                                      e.target.value;
                                    setCustomOptions(next);
                                  }}
                                  placeholder={t("choiceEn")}
                                  fullWidth
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <Input
                                  value={ch.labelAr}
                                  onChange={(e) => {
                                    const next = [...customOptions];
                                    next[gIdx].choices[cIdx].labelAr =
                                      e.target.value;
                                    setCustomOptions(next);
                                  }}
                                  placeholder={t("choiceAr")}
                                  fullWidth
                                />
                              </div>
                              <div className="sm:col-span-3">
                                <Input
                                  type="number"
                                  min={0}
                                  value={ch.extraPrice}
                                  onChange={(e) => {
                                    const next = [...customOptions];
                                    next[gIdx].choices[cIdx].extraPrice =
                                      e.target.value;
                                    setCustomOptions(next);
                                  }}
                                  placeholder={t("extraPrice")}
                                  fullWidth
                                />
                              </div>
                              <div className="text-end sm:col-span-1">
                                <Button
                                  isIconOnly
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  isDisabled={group.choices.length <= 1}
                                  onPress={() => {
                                    const next = [...customOptions];
                                    next[gIdx].choices = next[
                                      gIdx
                                    ].choices.filter((_, i) => i !== cIdx);
                                    setCustomOptions(next);
                                  }}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onPress={() => {
                              const next = [...customOptions];
                              next[gIdx].choices.push({
                                id: `ch-${Date.now()}-${next[gIdx].choices.length}`,
                                labelEn: "",
                                labelAr: "",
                                extraPrice: "0",
                              });
                              setCustomOptions(next);
                            }}
                          >
                            + {t("addChoice")}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-6 pt-2">
                    <Switch isSelected={isActive} onChange={setIsActive}>
                      <span className="text-xs">{t("isActive")}</span>
                    </Switch>
                    <Switch isSelected={isFeatured} onChange={setIsFeatured}>
                      <span className="text-xs">{t("isFeatured")}</span>
                    </Switch>
                  </div>
                </Drawer.Body>

                <Drawer.Footer className="border-t border-[var(--border-hairline)] pt-4">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    isDisabled={isSaving}
                  >
                    {t("save")}
                  </Button>
                </Drawer.Footer>
              </form>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>

      {/* Category Drawer */}
      <Drawer.Root isOpen={catDrawerOpen} onOpenChange={setCatDrawerOpen}>
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="flex h-full w-full max-w-md flex-col bg-[var(--bg-canvas)] p-6">
              <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <Drawer.Heading className="text-lg font-semibold">
                  {t("manageCategories")}
                </Drawer.Heading>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => setCatDrawerOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="flex-1 space-y-5 overflow-y-auto py-5 text-sm">
                <form onSubmit={handleAddCategory} className="space-y-3">
                  <Input
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder={t("categoryNameEn")}
                    required
                    fullWidth
                  />
                  <Input
                    value={catNameAr}
                    onChange={(e) => setCatNameAr(e.target.value)}
                    placeholder={t("categoryNameAr")}
                    required
                    fullWidth
                  />
                  <Input
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    placeholder={t("slug")}
                    required
                    fullWidth
                  />
                  <Button type="submit" variant="primary" fullWidth>
                    {t("addCategory")}
                  </Button>
                </form>

                <div className="space-y-2">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold">
                          {pickLocale(c.name, locale)}
                        </p>
                        <p className="text-[var(--ink-muted)]">{c.slug}</p>
                      </div>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="ghost"
                        onPress={async () => {
                          await fetch(`/api/admin/categories/${c.id}`, {
                            method: "DELETE",
                          });
                          setCategories((prev) =>
                            prev.filter((item) => item.id !== c.id)
                          );
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
