"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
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
  Separator,
  Switch,
  TextArea,
  toast,
} from "@heroui/react";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerCode: string;
  guestInfo: {
    fullName: string;
    phone: string;
    whatsapp?: string;
    city: string;
    address: string;
    notes?: string;
  };
  items: Array<{
    productId: string;
    sku: string;
    slug: string;
    name: { en: string; ar: string };
    size: string;
    color: string;
    unitPrice: number;
    unitCost: number;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  shippingCost: number;
  total: number;
  status: string;
  paymentStatus: string;
  deliveryStatus: string;
  adminNotes: string;
  history: Array<{
    status: string;
    paymentStatus: string;
    deliveryStatus: string;
    note?: string;
    updatedBy: string;
    updatedAt: string;
  }>;
  createdAt: string;
}

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

const PAYMENT_STATUSES = [
  "unpaid",
  "paid",
  "partially_paid",
  "refunded",
] as const;

const DELIVERY_STATUSES = [
  "not_shipped",
  "in_transit",
  "delivered",
  "returned",
] as const;

export function AdminOrdersClient({
  initialOrders,
  initialTotalPages,
  currency,
}: {
  initialOrders: AdminOrderRow[];
  initialTotalPages: number;
  currency: string;
}) {
  const t = useTranslations("admin.orders");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(
    null
  );
  const [editStatus, setEditStatus] = useState("pending");
  const [editPayment, setEditPayment] = useState("unpaid");
  const [editDelivery, setEditDelivery] = useState("not_shipped");
  const [editDiscount, setEditDiscount] = useState("0");
  const [editShippingCost, setEditShippingCost] = useState("0");
  const [editAdminNotes, setEditAdminNotes] = useState("");
  const [historyNote, setHistoryNote] = useState("");
  const [restockReturned, setRestockReturned] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchOrders = useCallback(
    async (
      targetPage: number,
      overrides?: { status?: string; q?: string; from?: string; to?: string }
    ) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        const qVal = overrides?.q ?? q;
        const stVal = overrides?.status ?? statusFilter;
        const fVal = overrides?.from ?? fromDate;
        const tVal = overrides?.to ?? toDate;
        if (qVal.trim()) params.set("q", qVal.trim());
        if (stVal !== "all") params.set("status", stVal);
        if (fVal) params.set("from", fVal);
        if (tVal) params.set("to", tVal);
        params.set("page", String(targetPage));

        const res = await fetch(`/api/admin/orders?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setOrders(data.items ?? []);
        setPage(data.page ?? targetPage);
        setTotalPages(data.totalPages ?? 1);
      } catch {
        toast.danger(commonT("error"));
      } finally {
        setIsLoading(false);
      }
    },
    [q, statusFilter, fromDate, toDate, commonT]
  );

  const openOrderDrawer = (order: AdminOrderRow) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPayment(order.paymentStatus);
    setEditDelivery(order.deliveryStatus);
    setEditDiscount(String(order.discount ?? 0));
    setEditShippingCost(String(order.shippingCost ?? 0));
    setEditAdminNotes(order.adminNotes ?? "");
    setHistoryNote("");
    setRestockReturned(false);
  };

  const handleSaveOrder = async () => {
    if (!selectedOrder) return;
    setIsSaving(true);
    try {
      const res = await fetch(
        `/api/admin/orders/${selectedOrder.orderNumber}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: editStatus,
            paymentStatus: editPayment,
            deliveryStatus: editDelivery,
            discount: Number(editDiscount || 0),
            shippingCost: Number(editShippingCost || 0),
            adminNotes: editAdminNotes,
            historyNote: historyNote.trim() || undefined,
            restockReturned: editStatus === "returned" ? restockReturned : undefined,
          }),
        }
      );
      if (!res.ok) throw new Error("Failed");
      toast.success(t("updatedSuccess"));
      setSelectedOrder(null);
      fetchOrders(page);
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchOrders(1);
        }}
        className="grid gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 md:grid-cols-12 md:items-end"
      >
        <div className="flex gap-2 md:col-span-4">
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

        <div className="md:col-span-3">
          <Select
            selectedKey={statusFilter}
            onSelectionChange={(k) => {
              if (k) {
                const next = String(k);
                setStatusFilter(next);
                fetchOrders(1, { status: next });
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
                {ORDER_STATUSES.map((st) => (
                  <ListBox.Item
                    key={st}
                    id={st}
                    textValue={t(`statuses.${st}`)}
                  >
                    {t(`statuses.${st}`)}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            fullWidth
          />
        </div>
        <div className="md:col-span-2">
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            fullWidth
          />
        </div>
        <div className="md:col-span-1">
          <Button type="submit" variant="outline" fullWidth>
            {commonT("confirm")}
          </Button>
        </div>
      </form>

      {/* Orders Table */}
      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-[var(--ink-muted)]">
            {commonT("loading")}
          </p>
        ) : orders.length === 0 ? (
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
                  <th className="px-4 py-3 text-start">{t("orderNumber")}</th>
                  <th className="px-4 py-3 text-start">{t("customer")}</th>
                  <th className="px-4 py-3 text-start">{t("status")}</th>
                  <th className="px-4 py-3 text-start">{t("paymentStatus")}</th>
                  <th className="px-4 py-3 text-start">{t("total")}</th>
                  <th className="px-4 py-3 text-start">{t("date")}</th>
                  <th className="px-4 py-3 text-end">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.guestInfo.fullName}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {order.customerCode} · {order.guestInfo.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={
                          order.status === "delivered"
                            ? "success"
                            : order.status === "cancelled" ||
                                order.status === "returned"
                              ? "danger"
                              : "warning"
                        }
                      >
                        <Chip.Label>
                          {t(
                            `statuses.${order.status}` as Parameters<
                              typeof t
                            >[0]
                          )}
                        </Chip.Label>
                      </Chip>
                    </td>
                    <td className="px-4 py-3">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={
                          order.paymentStatus === "paid"
                            ? "success"
                            : order.paymentStatus === "refunded"
                              ? "danger"
                              : "default"
                        }
                      >
                        <Chip.Label>
                          {t(
                            `payments.${order.paymentStatus}` as Parameters<
                              typeof t
                            >[0]
                          )}
                        </Chip.Label>
                      </Chip>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatPrice(order.total, locale, currency)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => openOrderDrawer(order)}
                      >
                        {t("manage")}
                      </Button>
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
            onPress={() => fetchOrders(page - 1)}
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
            onPress={() => fetchOrders(page + 1)}
          >
            {commonT("next")}
          </Button>
        </div>
      )}

      {/* Order Detail & Edit Drawer */}
      <Drawer.Root
        isOpen={Boolean(selectedOrder)}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null);
        }}
      >
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="flex h-full w-full max-w-xl flex-col bg-[var(--bg-canvas)] p-6">
              {selectedOrder && (
                <>
                  <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <Drawer.Heading className="text-lg font-semibold">
                        {t("detailsTitle")} — {selectedOrder.orderNumber}
                      </Drawer.Heading>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {selectedOrder.customerCode} ·{" "}
                        {selectedOrder.guestInfo.fullName}
                      </p>
                    </div>
                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => setSelectedOrder(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </Drawer.Header>

                  <Drawer.Body className="flex-1 space-y-5 overflow-y-auto py-5 text-sm">
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs space-y-1">
                      <p className="font-semibold">
                        {selectedOrder.guestInfo.fullName}
                      </p>
                      <p>{selectedOrder.guestInfo.phone}</p>
                      <p>
                        {selectedOrder.guestInfo.city} —{" "}
                        {selectedOrder.guestInfo.address}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                        {t("items")}
                      </p>
                      {selectedOrder.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.size}-${item.color}`}
                          className="flex justify-between text-xs"
                        >
                          <span>
                            {pickLocale(item.name, locale)} ({item.size}/
                            {item.color}) × {item.quantity}
                          </span>
                          <span className="font-semibold">
                            {formatPrice(item.lineTotal, locale, currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("status")}</Label>
                        <Select
                          selectedKey={editStatus}
                          onSelectionChange={(k) =>
                            k && setEditStatus(String(k))
                          }
                          fullWidth
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                          </Select.Trigger>
                          <Select.Popover>
                            <ListBox>
                              {ORDER_STATUSES.map((st) => (
                                <ListBox.Item
                                  key={st}
                                  id={st}
                                  textValue={t(`statuses.${st}`)}
                                >
                                  {t(`statuses.${st}`)}
                                </ListBox.Item>
                              ))}
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">{t("paymentStatus")}</Label>
                        <Select
                          selectedKey={editPayment}
                          onSelectionChange={(k) =>
                            k && setEditPayment(String(k))
                          }
                          fullWidth
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                          </Select.Trigger>
                          <Select.Popover>
                            <ListBox>
                              {PAYMENT_STATUSES.map((st) => (
                                <ListBox.Item
                                  key={st}
                                  id={st}
                                  textValue={t(`payments.${st}`)}
                                >
                                  {t(`payments.${st}`)}
                                </ListBox.Item>
                              ))}
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">{t("deliveryStatus")}</Label>
                        <Select
                          selectedKey={editDelivery}
                          onSelectionChange={(k) =>
                            k && setEditDelivery(String(k))
                          }
                          fullWidth
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                          </Select.Trigger>
                          <Select.Popover>
                            <ListBox>
                              {DELIVERY_STATUSES.map((st) => (
                                <ListBox.Item
                                  key={st}
                                  id={st}
                                  textValue={t(`deliveries.${st}`)}
                                >
                                  {t(`deliveries.${st}`)}
                                </ListBox.Item>
                              ))}
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("discount")}</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editDiscount}
                          onChange={(e) => setEditDiscount(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("shippingCost")}</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editShippingCost}
                          onChange={(e) => setEditShippingCost(e.target.value)}
                          fullWidth
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">{t("adminNotes")}</Label>
                      <TextArea
                        rows={2}
                        value={editAdminNotes}
                        onChange={(e) => setEditAdminNotes(e.target.value)}
                        fullWidth
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">{t("historyNote")}</Label>
                      <Input
                        value={historyNote}
                        onChange={(e) => setHistoryNote(e.target.value)}
                        fullWidth
                      />
                    </div>

                    {editStatus === "returned" && (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                        <Switch
                          isSelected={restockReturned}
                          onChange={setRestockReturned}
                          size="sm"
                        >
                          <span className="text-xs font-medium">
                            {t("restockReturned")}
                          </span>
                        </Switch>
                      </div>
                    )}

                    <Separator />

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                        {t("history")}
                      </p>
                      <div className="space-y-2">
                        {selectedOrder.history.map((h, i) => (
                          <div
                            key={i}
                            className="rounded-lg bg-[var(--bg-surface)] p-2.5 text-xs"
                          >
                            <p className="font-medium">
                              {h.status} · {h.paymentStatus} ·{" "}
                              {h.deliveryStatus}
                            </p>
                            {h.note && (
                              <p className="text-[var(--ink-muted)]">
                                {h.note}
                              </p>
                            )}
                            <p className="text-[10px] text-[var(--ink-muted)]">
                              {h.updatedBy} ·{" "}
                              {new Date(h.updatedAt).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Drawer.Body>

                  <Drawer.Footer className="border-t border-[var(--border-hairline)] pt-4">
                    <Button
                      variant="primary"
                      fullWidth
                      isDisabled={isSaving}
                      onPress={handleSaveOrder}
                    >
                      {t("saveChanges")}
                    </Button>
                  </Drawer.Footer>
                </>
              )}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
