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
  Separator,
  toast,
} from "@heroui/react";
import { formatPrice } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export interface AdminCustomerRow {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  city: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

interface CustomerProfileData {
  customer: AdminCustomerRow & { notes?: string };
  orders: Array<{
    orderNumber: string;
    total: number;
    status: string;
    paymentStatus: string;
    deliveryStatus: string;
    createdAt: string;
  }>;
}

export function AdminCustomersClient({
  initialCustomers,
  initialTotalPages,
  currency,
}: {
  initialCustomers: AdminCustomerRow[];
  initialTotalPages: number;
  currency: string;
}) {
  const t = useTranslations("admin.customers");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [customers, setCustomers] = useState(initialCustomers);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [isLoading, setIsLoading] = useState(false);
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);

  const fetchCustomers = useCallback(
    async (targetPage: number) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(targetPage) });
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`/api/admin/customers?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setCustomers(data.items ?? []);
        setPage(data.page ?? targetPage);
        setTotalPages(data.totalPages ?? 1);
      } catch {
        toast.danger(commonT("error"));
      } finally {
        setIsLoading(false);
      }
    },
    [q, commonT]
  );

  const openProfile = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/customers/${id}`);
      if (!res.ok) throw new Error("Failed");
      const data = (await res.json()) as CustomerProfileData;
      setProfile(data);
    } catch {
      toast.danger(commonT("error"));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchCustomers(1);
        }}
        className="flex gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
      >
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchPlaceholder")}
          fullWidth
        />
        <Button isIconOnly type="submit" variant="primary" aria-label="Search">
          <Search className="h-4 w-4" />
        </Button>
      </form>

      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-[var(--ink-muted)]">
            {commonT("loading")}
          </p>
        ) : customers.length === 0 ? (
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
                  <th className="px-4 py-3 text-start">{t("code")}</th>
                  <th className="px-4 py-3 text-start">{t("name")}</th>
                  <th className="px-4 py-3 text-start">{t("phone")}</th>
                  <th className="px-4 py-3 text-start">{t("city")}</th>
                  <th className="px-4 py-3 text-start">{t("ordersCount")}</th>
                  <th className="px-4 py-3 text-start">{t("totalSpent")}</th>
                  <th className="px-4 py-3 text-end" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {c.customerCode}
                    </td>
                    <td className="px-4 py-3 font-medium">{c.fullName}</td>
                    <td className="px-4 py-3 text-xs">{c.phone}</td>
                    <td className="px-4 py-3 text-xs">{c.city}</td>
                    <td className="px-4 py-3">{c.totalOrders}</td>
                    <td className="px-4 py-3 font-semibold">
                      {formatPrice(c.totalSpent, locale, currency)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => openProfile(c.id)}
                      >
                        {t("profileTitle")}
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
            onPress={() => fetchCustomers(page - 1)}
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
            onPress={() => fetchCustomers(page + 1)}
          >
            {commonT("next")}
          </Button>
        </div>
      )}

      <Drawer.Root
        isOpen={Boolean(profile)}
        onOpenChange={(open) => {
          if (!open) setProfile(null);
        }}
      >
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="flex h-full w-full max-w-lg flex-col bg-[var(--bg-canvas)] p-6">
              {profile && (
                <>
                  <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <Drawer.Heading className="text-lg font-semibold">
                        {profile.customer.fullName}
                      </Drawer.Heading>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {profile.customer.customerCode}
                      </p>
                    </div>
                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => setProfile(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </Drawer.Header>
                  <Drawer.Body className="flex-1 space-y-5 overflow-y-auto py-5 text-sm">
                    <div className="space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs">
                      <p>
                        <strong>{t("phone")}:</strong> {profile.customer.phone}
                      </p>
                      <p>
                        <strong>{t("city")}:</strong> {profile.customer.city}
                      </p>
                      <p>
                        <strong>{t("address")}:</strong>{" "}
                        {profile.customer.address}
                      </p>
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                        {t("orderHistory")}
                      </p>
                      {profile.orders.map((o) => (
                        <div
                          key={o.orderNumber}
                          className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs"
                        >
                          <div>
                            <p className="font-mono font-semibold">
                              {o.orderNumber}
                            </p>
                            <p className="text-[var(--ink-muted)]">
                              {new Date(o.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-end">
                            <p className="font-semibold">
                              {formatPrice(o.total, locale, currency)}
                            </p>
                            <Chip size="sm" variant="soft">
                              <Chip.Label>{o.status}</Chip.Label>
                            </Chip>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Drawer.Body>
                </>
              )}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
