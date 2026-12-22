"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Input,
  Label,
  ListBox,
  Select,
  toast,
} from "@heroui/react";
import { formatPrice } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export interface FinanceReportData {
  summary: {
    totalSales: number;
    collectedPayments: number;
    outstandingPayments: number;
    refunds: number;
    discounts: number;
    shippingCosts: number;
    productCosts: number;
    additionalExpenses: number;
    grossProfit: number;
    netProfit: number;
  };
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    date: string;
    notes: string;
    createdBy: string;
  }>;
  refunds: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    amount: number;
    reason: string;
    status: string;
    refundedAt: string;
    createdBy: string;
  }>;
}

export function AdminFinanceClient({
  initialReport,
  currency,
}: {
  initialReport: FinanceReportData;
  currency: string;
}) {
  const t = useTranslations("admin.finance");
  const rangeT = useTranslations("admin.ranges");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [report, setReport] = useState(initialReport);
  const [range, setRange] = useState("30d");

  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("shipping");
  const [expAmount, setExpAmount] = useState("");
  const [expNotes, setExpNotes] = useState("");

  const [refOrder, setRefOrder] = useState("");
  const [refAmount, setRefAmount] = useState("");
  const [refReason, setRefReason] = useState("");

  const reloadReport = useCallback(async (nextRange: string) => {
    setRange(nextRange);
    const res = await fetch(`/api/admin/finance?range=${nextRange}`);
    if (res.ok) {
      setReport(await res.json());
    }
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/finance/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: expTitle,
        category: expCategory,
        amount: Number(expAmount),
        notes: expNotes,
      }),
    });
    if (res.ok) {
      setExpTitle("");
      setExpAmount("");
      setExpNotes("");
      reloadReport(range);
      toast.success(t("addExpense"));
    } else {
      toast.danger(commonT("error"));
    }
  };

  const handleAddRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/finance/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: refOrder,
        amount: Number(refAmount),
        reason: refReason,
        status: "processed",
      }),
    });
    if (res.ok) {
      setRefOrder("");
      setRefAmount("");
      setRefReason("");
      reloadReport(range);
      toast.success(t("addRefund"));
    } else {
      toast.danger(commonT("error"));
    }
  };

  const s = report.summary;
  const kpis = [
    { label: t("totalSales"), value: s.totalSales },
    { label: t("collectedPayments"), value: s.collectedPayments },
    { label: t("outstandingPayments"), value: s.outstandingPayments },
    { label: t("refunds"), value: s.refunds },
    { label: t("discounts"), value: s.discounts },
    { label: t("shippingCosts"), value: s.shippingCosts },
    { label: t("productCosts"), value: s.productCosts },
    { label: t("additionalExpenses"), value: s.additionalExpenses },
    { label: t("grossProfit"), value: s.grossProfit },
    { label: t("netProfit"), value: s.netProfit },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["today", "7d", "30d", "month"] as const).map((preset) => (
            <Button
              key={preset}
              size="sm"
              variant={range === preset ? "primary" : "outline"}
              onPress={() => reloadReport(preset)}
            >
              {rangeT(preset)}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((item) => (
          <Card
            key={item.label}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
          >
            <Card.Content className="space-y-1">
              <p className="text-xs text-[var(--ink-muted)]">{item.label}</p>
              <p className="text-lg font-semibold">
                {formatPrice(item.value, locale, currency)}
              </p>
            </Card.Content>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Expenses */}
        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Card.Header className="pb-4">
            <Card.Title className="text-base font-semibold">
              {t("expensesTitle")}
            </Card.Title>
          </Card.Header>
          <Card.Content className="space-y-5">
            <form onSubmit={handleAddExpense} className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label className="text-xs">{t("expenseTitle")}</Label>
                <Input
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  required
                  fullWidth
                />
              </div>
              <div>
                <Label className="text-xs">{t("amount")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0.01}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  required
                  fullWidth
                />
              </div>
              <div>
                <Label className="text-xs">{t("expenseCategory")}</Label>
                <Select
                  selectedKey={expCategory}
                  onSelectionChange={(k) => k && setExpCategory(String(k))}
                  fullWidth
                >
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {(
                        [
                          "shipping",
                          "marketing",
                          "operations",
                          "inventory",
                          "other",
                        ] as const
                      ).map((cat) => (
                        <ListBox.Item
                          key={cat}
                          id={cat}
                          textValue={t(`categories.${cat}`)}
                        >
                          {t(`categories.${cat}`)}
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>
              <div className="sm:col-span-2 flex items-end gap-2">
                <Input
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder={t("notes")}
                  fullWidth
                />
                <Button type="submit" variant="primary" className="shrink-0">
                  {t("addExpense")}
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {report.expenses.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-[var(--ink-muted)]">
                      {t(`categories.${e.category}` as Parameters<typeof t>[0])} ·{" "}
                      {new Date(e.date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {formatPrice(e.amount, locale, currency)}
                    </span>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      onPress={async () => {
                        await fetch(`/api/admin/finance/expenses/${e.id}`, {
                          method: "DELETE",
                        });
                        reloadReport(range);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>

        {/* Refunds */}
        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Card.Header className="pb-4">
            <Card.Title className="text-base font-semibold">
              {t("refundsTitle")}
            </Card.Title>
          </Card.Header>
          <Card.Content className="space-y-5">
            <form onSubmit={handleAddRefund} className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">{t("orderNumber")}</Label>
                <Input
                  value={refOrder}
                  onChange={(e) => setRefOrder(e.target.value)}
                  placeholder="ORD-..."
                  required
                  fullWidth
                />
              </div>
              <div>
                <Label className="text-xs">{t("amount")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0.01}
                  value={refAmount}
                  onChange={(e) => setRefAmount(e.target.value)}
                  required
                  fullWidth
                />
              </div>
              <div className="sm:col-span-2 flex gap-2">
                <Input
                  value={refReason}
                  onChange={(e) => setRefReason(e.target.value)}
                  placeholder={t("reason")}
                  required
                  fullWidth
                />
                <Button type="submit" variant="primary" className="shrink-0">
                  {t("addRefund")}
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {report.refunds.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] p-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold">{r.orderNumber}</p>
                    <p className="text-[var(--ink-muted)]">
                      {r.customerName} — {r.reason}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="font-semibold">
                      {formatPrice(r.amount, locale, currency)}
                    </p>
                    <Chip size="sm" variant="soft" color="danger">
                      <Chip.Label>{r.status}</Chip.Label>
                    </Chip>
                  </div>
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}
