"use client";

import { useCallback, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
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
  Switch,
  Tabs,
  TextArea,
  toast,
} from "@heroui/react";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { InvoiceDTO } from "@/lib/services/invoice.service";
import { InvoiceTemplateView } from "@/components/invoices/InvoiceTemplateView";
import type { Locale, StoreSettingsDTO } from "@/lib/types/storefront";

interface CatalogOption {
  id: string;
  sku: string;
  name: { en: string; ar: string };
  price: number;
}

interface CustomerOption {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
}

export function AdminInvoicesClient({
  initialInvoices,
  initialTotalPages,
  catalogProducts,
  customers,
  settings,
}: {
  initialInvoices: InvoiceDTO[];
  initialTotalPages: number;
  catalogProducts: CatalogOption[];
  customers: CustomerOption[];
  settings: StoreSettingsDTO;
}) {
  const t = useTranslations("admin.invoices");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as Locale;

  const [invoices, setInvoices] = useState<InvoiceDTO[]>(initialInvoices);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [q, setQ] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [pubFilter, setPubFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Builder Drawer state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingInvoiceNo, setEditingInvoiceNo] = useState("INV-PREVIEW");
  const [slug, setSlug] = useState("");
  const [requireToken, setRequireToken] = useState(false);
  const [customerId, setCustomerId] = useState<string>("");
  const [customerCode, setCustomerCode] = useState("CUST-GUEST");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [city, setCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [items, setItems] = useState<
    Array<{
      productId?: string;
      sku: string;
      description: string;
      quantity: number;
      unitPrice: number;
    }>
  >([]);
  const [discount, setDiscount] = useState("0");
  const [shippingFee, setShippingFee] = useState(
    String(settings.defaultShippingFee)
  );
  const [taxRate, setTaxRate] = useState(
    settings.taxEnabled ? String(settings.taxRate) : "0"
  );
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [notes, setNotes] = useState("");

  // Design
  const [designLang, setDesignLang] = useState<"en" | "ar">(
    settings.defaultInvoiceLanguage || "en"
  );
  const [designStoreName, setDesignStoreName] = useState(
    settings.storeName.en
  );
  const [designLogoUrl, setDesignLogoUrl] = useState(settings.logoUrl || "");
  const [designContact, setDesignContact] = useState(
    `${settings.supportPhone} · ${settings.supportEmail}`
  );
  const [designTitle, setDesignTitle] = useState("INVOICE");
  const [designAccent, setDesignAccent] = useState("#141413");
  const [designLayout, setDesignLayout] = useState<
    "classic" | "modern" | "minimal"
  >("modern");
  const [designFooter, setDesignFooter] = useState(
    "Thank you for your business."
  );
  const [designPaymentInstructions, setDesignPaymentInstructions] =
    useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchInvoices = useCallback(
    async (
      targetPage: number,
      overrides?: { paymentStatus?: string; publicationStatus?: string }
    ) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(targetPage) });
        if (q.trim()) params.set("q", q.trim());
        const pay = overrides?.paymentStatus ?? paymentFilter;
        const pub = overrides?.publicationStatus ?? pubFilter;
        if (pay !== "all") params.set("paymentStatus", pay);
        if (pub !== "all") params.set("publicationStatus", pub);
        if (fromDate) params.set("from", fromDate);
        if (toDate) params.set("to", toDate);

        const res = await fetch(`/api/admin/invoices?${params.toString()}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setInvoices(data.items ?? []);
        setPage(data.page ?? targetPage);
        setTotalPages(data.totalPages ?? 1);
      } catch {
        toast.danger(commonT("error"));
      } finally {
        setIsLoading(false);
      }
    },
    [q, paymentFilter, pubFilter, fromDate, toDate, commonT]
  );

  const openNewBuilder = () => {
    setEditingId(null);
    setEditingInvoiceNo("INV-NEW");
    const rand = Math.random().toString(36).slice(2, 7);
    setSlug(`${settings.invoicePrefix.toLowerCase()}-${new Date().getFullYear()}-${rand}`);
    setRequireToken(false);
    setCustomerId("");
    setCustomerCode("CUST-GUEST");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCity("");
    setCustomerAddress("");
    setItems([
      {
        sku: "CUSTOM-01",
        description: "Custom Garment Item",
        quantity: 1,
        unitPrice: 100,
      },
    ]);
    setDiscount("0");
    setShippingFee(String(settings.defaultShippingFee));
    setTaxRate(settings.taxEnabled ? String(settings.taxRate) : "0");
    setPaymentStatus("unpaid");
    setNotes("");
    const lang = settings.defaultInvoiceLanguage || "en";
    setDesignLang(lang);
    setDesignStoreName(
      lang === "ar" ? settings.storeName.ar : settings.storeName.en
    );
    setDesignLogoUrl(settings.logoUrl || "");
    setDesignContact(`${settings.supportPhone} · ${settings.supportEmail}`);
    setDesignTitle(lang === "ar" ? "فاتورة" : "INVOICE");
    setDesignAccent("#141413");
    setDesignLayout("modern");
    setDesignFooter(
      lang === "ar" ? "شكراً لتعاملكم معنا" : "Thank you for your business."
    );
    setDesignPaymentInstructions("");
    setBuilderOpen(true);
  };

  const openEditBuilder = (inv: InvoiceDTO) => {
    setEditingId(inv.id);
    setEditingInvoiceNo(inv.invoiceNumber);
    setSlug(inv.slug);
    setRequireToken(inv.requireToken);
    setCustomerId(inv.customerId || "");
    setCustomerCode(inv.customerCode);
    setCustomerName(inv.customerName);
    setCustomerPhone(inv.customerPhone);
    setCustomerEmail(inv.customerEmail || "");
    setCity(inv.city);
    setCustomerAddress(inv.customerAddress || "");
    setItems(
      inv.items.map((i) => ({
        productId: i.productId,
        sku: i.sku,
        description: i.description,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      }))
    );
    setDiscount(String(inv.discount));
    setShippingFee(String(inv.shippingFee));
    setTaxRate(String(inv.taxRate));
    setPaymentStatus(inv.status);
    setNotes(inv.notes || "");
    setDesignLang(inv.design.language);
    setDesignStoreName(inv.design.storeName);
    setDesignLogoUrl(inv.design.logoUrl || "");
    setDesignContact(inv.design.storeContact);
    setDesignTitle(inv.design.invoiceTitle);
    setDesignAccent(inv.design.accentColor);
    setDesignLayout(inv.design.layout);
    setDesignFooter(inv.design.footerText);
    setDesignPaymentInstructions(inv.design.paymentInstructions);
    setBuilderOpen(true);
  };

  const previewInvoice: InvoiceDTO = useMemo(() => {
    const disc = Number(discount || 0);
    const ship = Number(shippingFee || 0);
    const taxR = Number(taxRate || 0);
    const mappedItems = items.map((i) => ({
      ...i,
      lineTotal: Math.round(i.quantity * i.unitPrice * 100) / 100,
    }));
    const subtotal = mappedItems.reduce((s, i) => s + i.lineTotal, 0);
    const taxable = Math.max(0, subtotal - disc);
    const taxAmount = Math.round(taxable * (taxR / 100) * 100) / 100;
    const total = Math.max(0, taxable + ship + taxAmount);

    return {
      id: editingId || "preview",
      invoiceNumber: editingInvoiceNo,
      slug: slug || "preview",
      requireToken,
      customerId: customerId || null,
      customerCode,
      customerName: customerName || "Customer Name",
      customerPhone: customerPhone || "+966 50 000 0000",
      customerEmail,
      customerAddress,
      city: city || "Riyadh",
      items: mappedItems,
      subtotal,
      discount: disc,
      shippingFee: ship,
      taxRate: taxR,
      taxAmount,
      total,
      currency: settings.currency,
      status: paymentStatus,
      publicationStatus: "draft",
      isArchived: false,
      notes,
      design: {
        logoUrl: designLogoUrl,
        storeName: designStoreName,
        storeContact: designContact,
        invoiceTitle: designTitle,
        accentColor: designAccent,
        layout: designLayout,
        footerText: designFooter,
        paymentInstructions: designPaymentInstructions,
        language: designLang,
      },
      history: [],
      issuedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
  }, [
    editingId,
    editingInvoiceNo,
    slug,
    requireToken,
    customerId,
    customerCode,
    customerName,
    customerPhone,
    customerEmail,
    customerAddress,
    city,
    items,
    discount,
    shippingFee,
    taxRate,
    settings.currency,
    paymentStatus,
    notes,
    designLogoUrl,
    designStoreName,
    designContact,
    designTitle,
    designAccent,
    designLayout,
    designFooter,
    designPaymentInstructions,
    designLang,
  ]);

  const handleSave = async (pubStatus: "draft" | "published") => {
    setIsSaving(true);
    try {
      const payload = {
        slug,
        requireToken,
        customerId: customerId || null,
        customerCode,
        customerName,
        customerPhone,
        customerEmail,
        customerAddress,
        city,
        items,
        discount: Number(discount || 0),
        shippingFee: Number(shippingFee || 0),
        taxRate: Number(taxRate || 0),
        currency: settings.currency,
        status: paymentStatus,
        publicationStatus: pubStatus,
        notes,
        design: {
          logoUrl: designLogoUrl,
          storeName: designStoreName,
          storeContact: designContact,
          invoiceTitle: designTitle,
          accentColor: designAccent,
          layout: designLayout,
          footerText: designFooter,
          paymentInstructions: designPaymentInstructions,
          language: designLang,
        },
      };

      const url = editingId
        ? `/api/admin/invoices/${editingId}`
        : "/api/admin/invoices";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.danger(data.error || commonT("error"));
        return;
      }

      toast.success(t("savedSuccess"));
      setBuilderOpen(false);
      fetchInvoices(page);
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublicationAction = async (
    id: string,
    publicationAction: "draft" | "published" | "revoked"
  ) => {
    const res = await fetch(`/api/admin/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicationAction }),
    });
    if (res.ok) {
      fetchInvoices(page);
    }
  };

  const handleArchive = async (id: string) => {
    const res = await fetch(`/api/admin/invoices/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      fetchInvoices(page);
    }
  };

  const buildPublicPath = (inv: InvoiceDTO) => {
    const base = `/${locale}/invoices/${inv.slug}`;
    return inv.requireToken && inv.publicToken
      ? `${base}?token=${encodeURIComponent(inv.publicToken)}`
      : base;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
        </div>
        <Button variant="primary" onPress={openNewBuilder} className="gap-2">
          <Plus className="h-4 w-4" />
          <span>{t("newInvoice")}</span>
        </Button>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchInvoices(1);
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

        <div className="md:col-span-2">
          <Select
            selectedKey={paymentFilter}
            onSelectionChange={(k) => {
              if (k) {
                const next = String(k);
                setPaymentFilter(next);
                fetchInvoices(1, { paymentStatus: next });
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
                <ListBox.Item id="all" textValue={t("allPayment")}>
                  {t("allPayment")}
                </ListBox.Item>
                {(["unpaid", "partially_paid", "paid", "cancelled"] as const).map(
                  (st) => (
                    <ListBox.Item key={st} id={st} textValue={t(`pay.${st}`)}>
                      {t(`pay.${st}`)}
                    </ListBox.Item>
                  )
                )}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Select
            selectedKey={pubFilter}
            onSelectionChange={(k) => {
              if (k) {
                const next = String(k);
                setPubFilter(next);
                fetchInvoices(1, { publicationStatus: next });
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
                <ListBox.Item id="all" textValue={t("allPub")}>
                  {t("allPub")}
                </ListBox.Item>
                {(["draft", "published", "revoked"] as const).map((st) => (
                  <ListBox.Item key={st} id={st} textValue={t(`pub.${st}`)}>
                    {t(`pub.${st}`)}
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
      </form>

      {/* Invoices Table */}
      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-[var(--ink-muted)]">
            {commonT("loading")}
          </p>
        ) : invoices.length === 0 ? (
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
                  <th className="px-4 py-3 text-start">{t("invoiceNumber")}</th>
                  <th className="px-4 py-3 text-start">{t("customer")}</th>
                  <th className="px-4 py-3 text-start">{t("total")}</th>
                  <th className="px-4 py-3 text-start">{t("paymentStatus")}</th>
                  <th className="px-4 py-3 text-start">
                    {t("publicationStatus")}
                  </th>
                  <th className="px-4 py-3 text-start">{t("slug")}</th>
                  <th className="px-4 py-3 text-end">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {invoices.map((inv) => {
                  const pubUrl = buildPublicPath(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-black/[0.02]">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{inv.customerName}</p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {inv.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatPrice(inv.total, locale, inv.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={inv.status === "paid" ? "success" : "warning"}
                        >
                          <Chip.Label>
                            {t(`pay.${inv.status}` as Parameters<typeof t>[0])}
                          </Chip.Label>
                        </Chip>
                      </td>
                      <td className="px-4 py-3">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={
                            inv.publicationStatus === "published"
                              ? "success"
                              : inv.publicationStatus === "revoked"
                                ? "danger"
                                : "default"
                          }
                        >
                          <Chip.Label>
                            {t(
                              `pub.${inv.publicationStatus}` as Parameters<
                                typeof t
                              >[0]
                            )}
                          </Chip.Label>
                        </Chip>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        /invoices/{inv.slug}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => openEditBuilder(inv)}
                          >
                            {t("editInvoice")}
                          </Button>
                          {inv.publicationStatus !== "published" ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onPress={() =>
                                handlePublicationAction(inv.id, "published")
                              }
                            >
                              {t("publish")}
                            </Button>
                          ) : (
                            <>
                              <a
                                href={pubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border-hairline)] px-2.5 text-xs font-medium hover:bg-black/5"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                onPress={() => {
                                  const full = `${window.location.origin}${pubUrl}`;
                                  window.open(
                                    `https://wa.me/?text=${encodeURIComponent(`${inv.invoiceNumber}: ${full}`)}`,
                                    "_blank"
                                  );
                                }}
                                aria-label={t("shareWhatsapp")}
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onPress={() =>
                                  handlePublicationAction(inv.id, "draft")
                                }
                              >
                                {t("unpublish")}
                              </Button>
                            </>
                          )}
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            onPress={() => handleArchive(inv.id)}
                            aria-label={t("archive")}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
            onPress={() => fetchInvoices(page - 1)}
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
            onPress={() => fetchInvoices(page + 1)}
          >
            {commonT("next")}
          </Button>
        </div>
      )}

      {/* Invoice Builder Drawer */}
      <Drawer.Root isOpen={builderOpen} onOpenChange={setBuilderOpen}>
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="flex h-full w-full max-w-4xl flex-col bg-[var(--bg-canvas)] p-6">
              <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <Drawer.Heading className="text-lg font-semibold">
                  {editingId ? t("editInvoice") : t("newInvoice")} (
                  {editingInvoiceNo})
                </Drawer.Heading>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => setBuilderOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </Drawer.Header>

              <Drawer.Body className="flex-1 overflow-y-auto py-5">
                <Tabs defaultSelectedKey="details" className="w-full">
                  <Tabs.ListContainer className="mb-5">
                    <Tabs.List>
                      <Tabs.Tab id="details">{t("detailsTab")}</Tabs.Tab>
                      <Tabs.Tab id="design">{t("designTab")}</Tabs.Tab>
                      <Tabs.Tab id="preview">{t("previewTab")}</Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>

                  {/* Tab 1: Customer & Items */}
                  <Tabs.Panel id="details" className="space-y-5 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("slug")}</Label>
                        <Input
                          value={slug}
                          onChange={(e) => setSlug(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("paymentStatus")}</Label>
                        <Select
                          selectedKey={paymentStatus}
                          onSelectionChange={(k) =>
                            k && setPaymentStatus(String(k))
                          }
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
                                  "unpaid",
                                  "partially_paid",
                                  "paid",
                                  "cancelled",
                                ] as const
                              ).map((st) => (
                                <ListBox.Item
                                  key={st}
                                  id={st}
                                  textValue={t(`pay.${st}`)}
                                >
                                  {t(`pay.${st}`)}
                                </ListBox.Item>
                              ))}
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>
                    </div>

                    <Switch isSelected={requireToken} onChange={setRequireToken}>
                      <span className="text-xs">{t("requireToken")}</span>
                    </Switch>

                    <div className="space-y-1">
                      <Label className="text-xs">{t("selectCustomer")}</Label>
                      <Select
                        selectedKey={customerId || "manual"}
                        onSelectionChange={(k) => {
                          const key = String(k);
                          if (key === "manual") {
                            setCustomerId("");
                            setCustomerCode("CUST-GUEST");
                            return;
                          }
                          const found = customers.find((c) => c.id === key);
                          if (found) {
                            setCustomerId(found.id);
                            setCustomerCode(found.customerCode);
                            setCustomerName(found.fullName);
                            setCustomerPhone(found.phone);
                            setCustomerEmail(found.email || "");
                            setCity(found.city);
                            setCustomerAddress(found.address);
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
                            <ListBox.Item
                              id="manual"
                              textValue={t("manualCustomer")}
                            >
                              {t("manualCustomer")}
                            </ListBox.Item>
                            {customers.map((c) => (
                              <ListBox.Item
                                key={c.id}
                                id={c.id}
                                textValue={`${c.fullName} (${c.customerCode})`}
                              >
                                {c.fullName} ({c.customerCode})
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                      </Select>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("customerName")}</Label>
                        <Input
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          required
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("customerPhone")}</Label>
                        <Input
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          required
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("city")}</Label>
                        <Input
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          required
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("address")}</Label>
                        <Input
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          fullWidth
                        />
                      </div>
                    </div>

                    {/* Catalog Quick Add */}
                    <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">
                          {t("addCatalogItem")}
                        </Label>
                        <Select
                          onSelectionChange={(k) => {
                            const prod = catalogProducts.find(
                              (p) => p.id === String(k)
                            );
                            if (prod) {
                              setItems((prev) => [
                                ...prev,
                                {
                                  productId: prod.id,
                                  sku: prod.sku,
                                  description: pickLocale(
                                    prod.name,
                                    designLang
                                  ),
                                  quantity: 1,
                                  unitPrice: prod.price,
                                },
                              ]);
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
                              {catalogProducts.map((p) => (
                                <ListBox.Item
                                  key={p.id}
                                  id={p.id}
                                  textValue={`${p.sku} — ${pickLocale(p.name, locale)}`}
                                >
                                  {p.sku} — {pickLocale(p.name, locale)} (
                                  {p.price})
                                </ListBox.Item>
                              ))}
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() =>
                          setItems((prev) => [
                            ...prev,
                            {
                              sku: "CUSTOM",
                              description: "Custom Item",
                              quantity: 1,
                              unitPrice: 0,
                            },
                          ])
                        }
                      >
                        {t("addCustomItem")}
                      </Button>
                    </div>

                    {/* Items List */}
                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <div
                          key={idx}
                          className="grid gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:grid-cols-12 sm:items-center"
                        >
                          <div className="sm:col-span-2">
                            <Input
                              value={item.sku}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx].sku = e.target.value;
                                setItems(next);
                              }}
                              placeholder={t("sku")}
                              fullWidth
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <Input
                              value={item.description}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx].description = e.target.value;
                                setItems(next);
                              }}
                              placeholder={t("description")}
                              fullWidth
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Input
                              type="number"
                              min={1}
                              value={String(item.quantity)}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx].quantity = Math.max(
                                  1,
                                  Number(e.target.value || 1)
                                );
                                setItems(next);
                              }}
                              fullWidth
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Input
                              type="number"
                              min={0}
                              value={String(item.unitPrice)}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx].unitPrice = Math.max(
                                  0,
                                  Number(e.target.value || 0)
                                );
                                setItems(next);
                              }}
                              fullWidth
                            />
                          </div>
                          <div className="text-end sm:col-span-1">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="ghost"
                              isDisabled={items.length <= 1}
                              onPress={() =>
                                setItems((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("discount")}</Label>
                        <Input
                          type="number"
                          min={0}
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("shippingFee")}</Label>
                        <Input
                          type="number"
                          min={0}
                          value={shippingFee}
                          onChange={(e) => setShippingFee(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("taxRate")}</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={taxRate}
                          onChange={(e) => setTaxRate(e.target.value)}
                          fullWidth
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">{t("notes")}</Label>
                      <TextArea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        fullWidth
                      />
                    </div>
                  </Tabs.Panel>

                  {/* Tab 2: Design */}
                  <Tabs.Panel id="design" className="space-y-4 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">{t("storeName")}</Label>
                        <Input
                          value={designStoreName}
                          onChange={(e) => setDesignStoreName(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("invoiceTitle")}</Label>
                        <Input
                          value={designTitle}
                          onChange={(e) => setDesignTitle(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("logoUrl")}</Label>
                        <Input
                          value={designLogoUrl}
                          onChange={(e) => setDesignLogoUrl(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("storeContact")}</Label>
                        <Input
                          value={designContact}
                          onChange={(e) => setDesignContact(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("accentColor")}</Label>
                        <Input
                          type="color"
                          value={designAccent}
                          onChange={(e) => setDesignAccent(e.target.value)}
                          fullWidth
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("layout")}</Label>
                        <Select
                          selectedKey={designLayout}
                          onSelectionChange={(k) =>
                            k &&
                            setDesignLayout(
                              String(k) as "classic" | "modern" | "minimal"
                            )
                          }
                          fullWidth
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                          </Select.Trigger>
                          <Select.Popover>
                            <ListBox>
                              <ListBox.Item id="modern" textValue="Modern">
                                Modern
                              </ListBox.Item>
                              <ListBox.Item id="classic" textValue="Classic">
                                Classic
                              </ListBox.Item>
                              <ListBox.Item id="minimal" textValue="Minimal">
                                Minimal
                              </ListBox.Item>
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("language")}</Label>
                        <Select
                          selectedKey={designLang}
                          onSelectionChange={(k) =>
                            k && setDesignLang(String(k) as "en" | "ar")
                          }
                          fullWidth
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                          </Select.Trigger>
                          <Select.Popover>
                            <ListBox>
                              <ListBox.Item id="en" textValue="English">
                                English
                              </ListBox.Item>
                              <ListBox.Item id="ar" textValue="العربية">
                                العربية
                              </ListBox.Item>
                            </ListBox>
                          </Select.Popover>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        {t("paymentInstructions")}
                      </Label>
                      <TextArea
                        rows={2}
                        value={designPaymentInstructions}
                        onChange={(e) =>
                          setDesignPaymentInstructions(e.target.value)
                        }
                        fullWidth
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">{t("footerText")}</Label>
                      <Input
                        value={designFooter}
                        onChange={(e) => setDesignFooter(e.target.value)}
                        fullWidth
                      />
                    </div>
                  </Tabs.Panel>

                  {/* Tab 3: Live Preview */}
                  <Tabs.Panel id="preview">
                    <InvoiceTemplateView invoice={previewInvoice} />
                  </Tabs.Panel>
                </Tabs>
              </Drawer.Body>

              <Drawer.Footer className="flex justify-end gap-3 border-t border-[var(--border-hairline)] pt-4">
                <Button
                  variant="outline"
                  isDisabled={isSaving}
                  onPress={() => handleSave("draft")}
                >
                  {t("saveDraft")}
                </Button>
                <Button
                  variant="primary"
                  isDisabled={isSaving}
                  onPress={() => handleSave("published")}
                >
                  {t("savePublish")}
                </Button>
              </Drawer.Footer>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
