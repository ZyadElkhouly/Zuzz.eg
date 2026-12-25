"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpDown, History, Package, Search, X } from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Drawer,
  EmptyState,
  Input,
  Label,
  ListBox,
  Select,
  toast,
} from "@heroui/react";
import type {
  InventoryVariantRow,
  StockMovementRow,
} from "@/lib/services/admin.service";
import type { Locale } from "@/lib/types/storefront";
import { pickLocale } from "@/lib/utils/format";

export function AdminInventoryClient({
  initialItems,
  initialMovements,
}: {
  initialItems: InventoryVariantRow[];
  initialMovements: StockMovementRow[];
}) {
  const t = useTranslations("admin.inventory");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [items, setItems] = useState<InventoryVariantRow[]>(initialItems);
  const [movements, setMovements] =
    useState<StockMovementRow[]>(initialMovements);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"stock" | "movements">("stock");
  const [isLoading, setIsLoading] = useState(false);

  // Adjustment Drawer
  const [adjustingItem, setAdjustingItem] =
    useState<InventoryVariantRow | null>(null);
  const [mode, setMode] = useState<"increase" | "decrease" | "set">("increase");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchInventory = useCallback(
    async (nextQ?: string, nextStatus?: string) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        const qVal = nextQ ?? q;
        const stVal = nextStatus ?? statusFilter;
        if (qVal.trim()) params.set("q", qVal.trim());
        if (stVal && stVal !== "all") params.set("status", stVal);

        const res = await fetch(`/api/admin/inventory?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setItems(data.items ?? []);
        setMovements(data.movements ?? []);
      } catch {
        toast.danger(commonT("error"));
      } finally {
        setIsLoading(false);
      }
    },
    [q, statusFilter, commonT]
  );

  const openAdjust = (item: InventoryVariantRow) => {
    setAdjustingItem(item);
    setMode("increase");
    setQuantity("1");
    setReason("");
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingItem) return;

    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: adjustingItem.productId,
          variantId: adjustingItem.variantId,
          color: adjustingItem.color,
          size: adjustingItem.size,
          mode,
          quantity: Number(quantity),
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.danger(data.error || commonT("error"));
        return;
      }

      toast.success(t("adjustedSuccess"));
      setAdjustingItem(null);
      await fetchInventory();
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "stock" ? "primary" : "outline"}
            size="sm"
            onPress={() => setActiveTab("stock")}
            className="gap-1.5"
          >
            <Package className="h-4 w-4" />
            <span>{t("stockTab")}</span>
          </Button>
          <Button
            variant={activeTab === "movements" ? "primary" : "outline"}
            size="sm"
            onPress={() => setActiveTab("movements")}
            className="gap-1.5"
          >
            <History className="h-4 w-4" />
            <span>{t("movementsTab")}</span>
          </Button>
        </div>
      </div>

      {activeTab === "stock" ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchInventory();
            }}
            className="grid gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 md:grid-cols-12 md:items-end"
          >
            <div className="flex items-center gap-2 md:col-span-6">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("searchPlaceholder")}
                fullWidth
              />
              <Button isIconOnly type="submit" variant="primary" aria-label="Search">
                <Search className="h-4 w-4" />
              </Button>
            </div>

            <div className="md:col-span-4">
              <Select
                selectedKey={statusFilter}
                onSelectionChange={(k) => {
                  if (k) {
                    const next = String(k);
                    setStatusFilter(next);
                    fetchInventory(q, next);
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
                    <ListBox.Item id="all" textValue={t("allStatuses")}>
                      {t("allStatuses")}
                    </ListBox.Item>
                    <ListBox.Item id="in_stock" textValue={t("inStock")}>
                      {t("inStock")}
                    </ListBox.Item>
                    <ListBox.Item id="low_stock" textValue={t("lowStock")}>
                      {t("lowStock")}
                    </ListBox.Item>
                    <ListBox.Item id="out_of_stock" textValue={t("outOfStock")}>
                      {t("outOfStock")}
                    </ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onPress={() => {
                  setQ("");
                  setStatusFilter("all");
                  fetchInventory("", "all");
                }}
              >
                {commonT("cancel")}
              </Button>
            </div>
          </form>

          <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {isLoading ? (
              <p className="p-8 text-center text-sm text-[var(--ink-muted)]">
                {commonT("loading")}
              </p>
            ) : items.length === 0 ? (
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
                      <th className="px-4 py-3 text-start">{t("product")}</th>
                      <th className="px-4 py-3 text-start">{t("color")}</th>
                      <th className="px-4 py-3 text-start">{t("size")}</th>
                      <th className="px-4 py-3 text-start">{t("sku")}</th>
                      <th className="px-4 py-3 text-start">{t("available")}</th>
                      <th className="px-4 py-3 text-start">{t("sold")}</th>
                      <th className="px-4 py-3 text-start">{t("status")}</th>
                      <th className="px-4 py-3 text-end">{t("actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {items.map((item) => (
                      <tr
                        key={`${item.productId}-${item.variantId || item.sku}`}
                        className="hover:bg-black/[0.02]"
                      >
                        <td className="px-4 py-3 font-medium">
                          {pickLocale(item.productName, locale)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {item.colorHex && (
                              <span
                                className="h-3 w-3 rounded-full border border-black/15"
                                style={{ backgroundColor: item.colorHex }}
                              />
                            )}
                            <span>{item.color}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          EU {item.size}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                          {item.sku}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {item.availableStock}
                        </td>
                        <td className="px-4 py-3 text-[var(--ink-muted)]">
                          {item.soldQuantity}
                        </td>
                        <td className="px-4 py-3">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={
                              item.stockStatus === "in_stock"
                                ? "success"
                                : item.stockStatus === "low_stock"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            <Chip.Label>
                              {item.stockStatus === "in_stock"
                                ? t("inStock")
                                : item.stockStatus === "low_stock"
                                  ? t("lowStock")
                                  : t("outOfStock")}
                            </Chip.Label>
                          </Chip>
                        </td>
                        <td className="px-4 py-3 text-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => openAdjust(item)}
                            className="gap-1.5"
                          >
                            <ArrowUpDown className="h-3.5 w-3.5" />
                            <span>{t("adjust")}</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {movements.length === 0 ? (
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
                    <th className="px-4 py-3 text-start">{t("date")}</th>
                    <th className="px-4 py-3 text-start">{t("product")}</th>
                    <th className="px-4 py-3 text-start">{t("sku")}</th>
                    <th className="px-4 py-3 text-start">{t("type")}</th>
                    <th className="px-4 py-3 text-start">{t("change")}</th>
                    <th className="px-4 py-3 text-start">{t("reason")}</th>
                    <th className="px-4 py-3 text-start">{t("adminUser")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-black/[0.02]">
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {pickLocale(m.productName, locale)}
                        </p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {m.color} · EU {m.size}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{m.sku}</td>
                      <td className="px-4 py-3">
                        <Chip size="sm" variant="soft">
                          <Chip.Label>{m.type}</Chip.Label>
                        </Chip>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {m.previousQuantity} → {m.newQuantity}{" "}
                        <span
                          className={
                            m.delta >= 0 ? "text-emerald-600" : "text-red-600"
                          }
                        >
                          ({m.delta >= 0 ? `+${m.delta}` : m.delta})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">{m.reason}</td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {m.adminUser || m.orderNumber || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Adjust Stock Drawer */}
      <Drawer.Root
        isOpen={Boolean(adjustingItem)}
        onOpenChange={(open) => {
          if (!open) setAdjustingItem(null);
        }}
      >
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="w-full max-w-md bg-[var(--bg-surface)] p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{t("adjustTitle")}</h2>
                  {adjustingItem && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      {pickLocale(adjustingItem.productName, locale)} ·{" "}
                      {adjustingItem.color} · EU {adjustingItem.size} (
                      {adjustingItem.sku})
                    </p>
                  )}
                </div>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => setAdjustingItem(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {adjustingItem && (
                <form onSubmit={handleAdjustSubmit} className="space-y-4">
                  <div className="rounded-xl bg-[var(--bg-canvas)] p-3 text-xs">
                    <span className="text-[var(--ink-muted)]">
                      {t("currentStock")}:{" "}
                    </span>
                    <span className="font-semibold">
                      {adjustingItem.availableStock}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("mode")}</Label>
                    <Select
                      selectedKey={mode}
                      onSelectionChange={(k) =>
                        k && setMode(String(k) as "increase" | "decrease" | "set")
                      }
                      fullWidth
                    >
                      <Select.Trigger>
                        <Select.Value />
                        <Select.Indicator />
                      </Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          <ListBox.Item id="increase" textValue={t("modeIncrease")}>
                            {t("modeIncrease")}
                          </ListBox.Item>
                          <ListBox.Item id="decrease" textValue={t("modeDecrease")}>
                            {t("modeDecrease")}
                          </ListBox.Item>
                          <ListBox.Item id="set" textValue={t("modeSet")}>
                            {t("modeSet")}
                          </ListBox.Item>
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("quantity")}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      required
                      fullWidth
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("reason")}</Label>
                    <Input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={t("reasonPlaceholder")}
                      required
                      fullWidth
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-4">
                    <Button
                      type="button"
                      variant="ghost"
                      onPress={() => setAdjustingItem(null)}
                      isDisabled={isSaving}
                    >
                      {commonT("cancel")}
                    </Button>
                    <Button type="submit" variant="primary" isDisabled={isSaving}>
                      {t("saveAdjustment")}
                    </Button>
                  </div>
                </form>
              )}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
