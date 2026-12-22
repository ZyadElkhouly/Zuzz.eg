"use client";

import { useTranslations } from "next-intl";
import { Copy, Download, MessageCircle, Printer } from "lucide-react";
import { Button, EmptyState, toast } from "@heroui/react";
import { InvoiceTemplateView } from "@/components/invoices/InvoiceTemplateView";
import type { InvoiceDTO } from "@/lib/services/invoice.service";

export function PublicInvoiceClient({
  invoice,
  token,
}: {
  invoice: InvoiceDTO | null;
  token?: string;
}) {
  const t = useTranslations("publicInvoice");

  if (!invoice) {
    return (
      <div className="atelier-container py-20">
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 text-center">
          <h1 className="text-2xl font-semibold">{t("notFoundTitle")}</h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            {t("notFoundDesc")}
          </p>
        </EmptyState>
      </div>
    );
  }

  const pdfHref = token
    ? `/api/invoices/${invoice.slug}/pdf?token=${encodeURIComponent(token)}`
    : `/api/invoices/${invoice.slug}/pdf`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success(t("copied"));
  };

  const handleShareWhatsapp = () => {
    const url = window.location.href;
    const text = `${invoice.design.storeName} — ${invoice.invoiceNumber}\n${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="atelier-container py-8 md:py-12">
      <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-end gap-2 print:hidden">
        <Button
          variant="outline"
          size="sm"
          onPress={() => window.print()}
          className="gap-1.5"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{t("print")}</span>
        </Button>

        <a
          href={pdfHref}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-3.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t("downloadPdf")}</span>
        </a>

        <Button
          variant="outline"
          size="sm"
          onPress={handleCopy}
          className="gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>{t("copyLink")}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onPress={handleShareWhatsapp}
          className="gap-1.5"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>{t("shareWhatsapp")}</span>
        </Button>
      </div>

      <InvoiceTemplateView invoice={invoice} />
    </div>
  );
}
