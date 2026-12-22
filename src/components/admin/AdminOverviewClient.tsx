"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Alert,
  Button,
  Card,
  Chip,
  Input,
  Skeleton,
} from "@heroui/react";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export interface OverviewData {
  range: string;
  metrics: {
    grossRevenue: number;
    collectedRevenue: number;
    outstandingPayments: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    totalProducts: number;
    averageOrderValue: number;
    productCosts: number;
    shippingCosts: number;
    totalExpenses: number;
    totalRefunds: number;
    grossProfit: number;
    netProfit: number;
  };
  ordersByStatus: Record<string, number>;
  revenueSeries: Array<{
    date: string;
    grossRevenue: number;
    collectedRevenue: number;
    orders: number;
  }>;
  recentOrders: Array<{
    orderNumber: string;
    customerCode: string;
    customerName: string;
    phone: string;
    total: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  bestSellingProducts: Array<{
    productId: string;
    sku: string;
    name: { en: string; ar: string };
    unitsSold: number;
    revenue: number;
  }>;
  lowStockProducts: Array<{
    id: string;
    sku: string;
    slug: string;
    name: { en: string; ar: string };
    stockQuantity: number;
    price: number;
  }>;
}

export function AdminOverviewClient({
  initialData,
  currency,
}: {
  initialData: OverviewData;
  currency: string;
}) {
  const t = useTranslations("admin.overview");
  const rangeT = useTranslations("admin.ranges");
  const orderStatusT = useTranslations("admin.orders.statuses");
  const locale = useLocale() as Locale;

  const [data, setData] = useState<OverviewData>(initialData);
  const [range, setRange] = useState<string>(initialData.range || "30d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRange = useCallback(
    async (nextRange: string, from?: string, to?: string) => {
      setRange(nextRange);
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ range: nextRange });
        if (nextRange === "custom" && from && to) {
          params.set("from", from);
          params.set("to", to);
        }
        const res = await fetch(`/api/admin/overview?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const json = (await res.json()) as OverviewData;
        setData(json);
      } catch {
        setError("Failed to load analytics");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const maxChartVal = Math.max(
    1,
    ...data.revenueSeries.map((d) => Math.max(d.grossRevenue, d.collectedRevenue))
  );

  const kpis = [
    {
      label: t("grossRevenue"),
      value: formatPrice(data.metrics.grossRevenue, locale, currency),
    },
    {
      label: t("collectedRevenue"),
      value: formatPrice(data.metrics.collectedRevenue, locale, currency),
    },
    {
      label: t("netProfit"),
      value: formatPrice(data.metrics.netProfit, locale, currency),
    },
    {
      label: t("totalExpenses"),
      value: formatPrice(data.metrics.totalExpenses, locale, currency),
    },
    { label: t("totalOrders"), value: String(data.metrics.totalOrders) },
    { label: t("pendingOrders"), value: String(data.metrics.pendingOrders) },
    { label: t("completedOrders"), value: String(data.metrics.completedOrders) },
    { label: t("cancelledOrders"), value: String(data.metrics.cancelledOrders) },
    { label: t("totalCustomers"), value: String(data.metrics.totalCustomers) },
    { label: t("totalProducts"), value: String(data.metrics.totalProducts) },
    {
      label: t("avgOrderValue"),
      value: formatPrice(data.metrics.averageOrderValue, locale, currency),
    },
    {
      label: t("productCosts"),
      value: formatPrice(data.metrics.productCosts, locale, currency),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t("subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["today", "7d", "30d", "month"] as const).map((preset) => (
            <Button
              key={preset}
              size="sm"
              variant={range === preset ? "primary" : "outline"}
              onPress={() => loadRange(preset)}
            >
              {rangeT(preset)}
            </Button>
          ))}
          <Button
            size="sm"
            variant={range === "custom" ? "primary" : "outline"}
            onPress={() => setRange("custom")}
          >
            {rangeT("custom")}
          </Button>
        </div>
      </div>

      {range === "custom" && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="space-y-1">
            <span className="text-xs text-[var(--ink-muted)]">
              {rangeT("from")}
            </span>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <span className="text-xs text-[var(--ink-muted)]">
              {rangeT("to")}
            </span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            isDisabled={!fromDate || !toDate}
            onPress={() => loadRange("custom", fromDate, toDate)}
          >
            {rangeT("apply")}
          </Button>
        </div>
      )}

      {error && (
        <Alert status="danger">
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <Card
                key={kpi.label}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
              >
                <Card.Content className="space-y-1">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    {kpi.label}
                  </p>
                  <p className="text-xl font-semibold tracking-tight">
                    {kpi.value}
                  </p>
                </Card.Content>
              </Card>
            ))}
          </div>

          {/* Revenue Chart + Orders by Status */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
              <Card.Header className="pb-4">
                <Card.Title className="text-base font-semibold">
                  {t("revenueChart")}
                </Card.Title>
              </Card.Header>
              <Card.Content>
                {data.revenueSeries.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
                    {t("noData")}
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex h-48 items-end gap-2 overflow-x-auto border-b border-[var(--border-hairline)] pb-2">
                      {data.revenueSeries.map((point) => {
                        const grossPct = Math.round(
                          (point.grossRevenue / maxChartVal) * 100
                        );
                        const collectedPct = Math.round(
                          (point.collectedRevenue / maxChartVal) * 100
                        );
                        return (
                          <div
                            key={point.date}
                            className="flex min-w-8 flex-1 flex-col items-center gap-1"
                            title={`${point.date}: ${point.grossRevenue} / ${point.collectedRevenue}`}
                          >
                            <div className="flex h-36 w-full items-end justify-center gap-1">
                              <div
                                className="w-2.5 rounded-t bg-neutral-300"
                                style={{ height: `${Math.max(4, grossPct)}%` }}
                              />
                              <div
                                className="w-2.5 rounded-t bg-[var(--ink-primary)]"
                                style={{
                                  height: `${Math.max(4, collectedPct)}%`,
                                }}
                              />
                            </div>
                            <span className="text-[10px] text-[var(--ink-muted)]">
                              {point.date.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-neutral-300" />
                        {t("grossRevenue")}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[var(--ink-primary)]" />
                        {t("collectedRevenue")}
                      </span>
                    </div>
                  </div>
                )}
              </Card.Content>
            </Card>

            <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
              <Card.Header className="pb-4">
                <Card.Title className="text-base font-semibold">
                  {t("orderStats")}
                </Card.Title>
              </Card.Header>
              <Card.Content className="space-y-2.5">
                {Object.entries(data.ordersByStatus).map(([status, count]) => (
                  <div
                    key={status}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-[var(--ink-muted)]">
                      {orderStatusT(status as Parameters<typeof orderStatusT>[0])}
                    </span>
                    <Chip size="sm" variant="soft">
                      <Chip.Label>{count}</Chip.Label>
                    </Chip>
                  </div>
                ))}
              </Card.Content>
            </Card>
          </div>

          {/* Recent Orders, Best Selling, Low Stock */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <Card.Header className="pb-3">
                <Card.Title className="text-base font-semibold">
                  {t("recentOrders")}
                </Card.Title>
              </Card.Header>
              <Card.Content className="space-y-3">
                {data.recentOrders.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("noData")}
                  </p>
                ) : (
                  data.recentOrders.map((o) => (
                    <div
                      key={o.orderNumber}
                      className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2 text-xs last:border-0"
                    >
                      <div>
                        <p className="font-mono font-semibold">
                          {o.orderNumber}
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          {o.customerName}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="font-semibold">
                          {formatPrice(o.total, locale, currency)}
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          {orderStatusT(
                            o.status as Parameters<typeof orderStatusT>[0]
                          )}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </Card.Content>
            </Card>

            <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <Card.Header className="pb-3">
                <Card.Title className="text-base font-semibold">
                  {t("bestSelling")}
                </Card.Title>
              </Card.Header>
              <Card.Content className="space-y-3">
                {data.bestSellingProducts.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("noData")}
                  </p>
                ) : (
                  data.bestSellingProducts.map((p) => (
                    <div
                      key={p.productId}
                      className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2 text-xs last:border-0"
                    >
                      <div>
                        <p className="font-medium">
                          {pickLocale(p.name, locale)}
                        </p>
                        <p className="text-[var(--ink-muted)]">{p.sku}</p>
                      </div>
                      <div className="text-end">
                        <p className="font-semibold">
                          {t("unitsSold", { count: p.unitsSold })}
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          {formatPrice(p.revenue, locale, currency)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </Card.Content>
            </Card>

            <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <Card.Header className="pb-3">
                <Card.Title className="text-base font-semibold">
                  {t("lowStock")}
                </Card.Title>
              </Card.Header>
              <Card.Content className="space-y-3">
                {data.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("noData")}
                  </p>
                ) : (
                  data.lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2 text-xs last:border-0"
                    >
                      <div>
                        <p className="font-medium">
                          {pickLocale(p.name, locale)}
                        </p>
                        <p className="text-[var(--ink-muted)]">{p.sku}</p>
                      </div>
                      <Chip
                        size="sm"
                        color={p.stockQuantity <= 3 ? "danger" : "warning"}
                        variant="soft"
                      >
                        <Chip.Label>
                          {t("stockLeft", { count: p.stockQuantity })}
                        </Chip.Label>
                      </Chip>
                    </div>
                  ))
                )}
              </Card.Content>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
