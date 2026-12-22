"use client";

import { Chip, Separator } from "@heroui/react";
import { formatPrice } from "@/lib/utils/format";
import type { InvoiceDTO } from "@/lib/services/invoice.service";

export function InvoiceTemplateView({ invoice }: { invoice: InvoiceDTO }) {
  const lang = invoice.design.language || "en";
  const dir = lang === "ar" ? "rtl" : "ltr";
  const accent = invoice.design.accentColor || "#141413";
  const layout = invoice.design.layout || "modern";

  const labels =
    lang === "ar"
      ? {
          billTo: "فاتورة إلى",
          invoiceNo: "رقم الفاتورة",
          date: "تاريخ الإصدار",
          status: "حالة الدفع",
          item: "البند",
          qty: "الكمية",
          unitPrice: "سعر الوحدة",
          total: "الإجمالي",
          subtotal: "المجموع الفرعي",
          discount: "الخصم",
          shipping: "الشحن",
          tax: "الضريبة",
          finalAmount: "المبلغ النهائي",
          notes: "ملاحظات",
          paymentInstructions: "تعليمات الدفع",
          statuses: {
            unpaid: "غير مدفوعة",
            partially_paid: "مدفوعة جزئياً",
            paid: "مدفوعة",
            cancelled: "ملغاة",
          },
        }
      : {
          billTo: "Bill To",
          invoiceNo: "Invoice #",
          date: "Issue Date",
          status: "Payment Status",
          item: "Item Description",
          qty: "Qty",
          unitPrice: "Unit Price",
          total: "Total",
          subtotal: "Subtotal",
          discount: "Discount",
          shipping: "Shipping",
          tax: "Tax",
          finalAmount: "Final Amount",
          notes: "Notes",
          paymentInstructions: "Payment Instructions",
          statuses: {
            unpaid: "Unpaid",
            partially_paid: "Partially Paid",
            paid: "Paid",
            cancelled: "Cancelled",
          },
        };

  return (
    <div
      dir={dir}
      className={`mx-auto w-full max-w-3xl rounded-2xl border border-[var(--border-hairline)] bg-white p-6 text-[#141413] shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none ${
        layout === "classic" ? "font-serif" : ""
      }`}
    >
      {/* Top Accent Bar for modern layout */}
      {layout === "modern" && (
        <div
          className="-mx-6 -mt-6 mb-8 h-2 rounded-t-2xl sm:-mx-10 sm:-mt-10 print:mx-0 print:mt-0"
          style={{ backgroundColor: accent }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
        <div className="space-y-2">
          {invoice.design.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={invoice.design.logoUrl}
              alt={invoice.design.storeName}
              className="h-12 w-auto object-contain"
            />
          )}
          <h2
            className="text-2xl font-bold tracking-tight"
            style={{ color: accent }}
          >
            {invoice.design.storeName}
          </h2>
          {invoice.design.storeContact && (
            <p className="text-xs text-[#6b6862]">
              {invoice.design.storeContact}
            </p>
          )}
        </div>

        <div className="space-y-1 text-start sm:text-end">
          <p
            className="text-xl font-semibold tracking-wider uppercase"
            style={{ color: accent }}
          >
            {invoice.design.invoiceTitle}
          </p>
          <p className="font-mono text-xs font-semibold">
            {labels.invoiceNo}: {invoice.invoiceNumber}
          </p>
          <p className="text-xs text-[#6b6862]">
            {labels.date}:{" "}
            {new Date(invoice.issuedAt).toLocaleDateString(
              lang === "ar" ? "ar-SA" : "en-US"
            )}
          </p>
          <div className="pt-1">
            <Chip
              size="sm"
              variant="soft"
              color={
                invoice.status === "paid"
                  ? "success"
                  : invoice.status === "cancelled"
                    ? "danger"
                    : "warning"
              }
            >
              <Chip.Label>
                {labels.statuses[
                  invoice.status as keyof typeof labels.statuses
                ] || invoice.status}
              </Chip.Label>
            </Chip>
          </div>
        </div>
      </div>

      <Separator className="my-6" />

      {/* Bill To */}
      <div className="mb-8 space-y-1 text-sm">
        <p className="text-xs font-semibold tracking-wider text-[#6b6862] uppercase">
          {labels.billTo}
        </p>
        <p className="font-semibold">{invoice.customerName}</p>
        <p className="text-xs text-[#6b6862]">
          {invoice.customerCode} · {invoice.customerPhone}
        </p>
        <p className="text-xs text-[#6b6862]">
          {invoice.city}
          {invoice.customerAddress ? ` — ${invoice.customerAddress}` : ""}
        </p>
      </div>

      {/* Items Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead>
            <tr
              className="border-b text-xs uppercase"
              style={{
                borderColor: layout === "minimal" ? "#e5e5e5" : accent,
                color: "#6b6862",
              }}
            >
              <th className="py-2.5 text-start">{labels.item}</th>
              <th className="py-2.5 text-end">{labels.qty}</th>
              <th className="py-2.5 text-end">{labels.unitPrice}</th>
              <th className="py-2.5 text-end">{labels.total}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efede8]">
            {invoice.items.map((item, idx) => (
              <tr key={`${item.sku}-${idx}`}>
                <td className="py-3">
                  <p className="font-medium">{item.description}</p>
                  <p className="font-mono text-[11px] text-[#6b6862]">
                    {item.sku}
                  </p>
                </td>
                <td className="py-3 text-end">{item.quantity}</td>
                <td className="py-3 text-end">
                  {formatPrice(item.unitPrice, lang, invoice.currency)}
                </td>
                <td className="py-3 text-end font-semibold">
                  {formatPrice(item.lineTotal, lang, invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-6 flex justify-end">
        <div className="w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between text-[#6b6862]">
            <span>{labels.subtotal}</span>
            <span>{formatPrice(invoice.subtotal, lang, invoice.currency)}</span>
          </div>
          {invoice.discount > 0 && (
            <div className="flex justify-between text-[#6b6862]">
              <span>{labels.discount}</span>
              <span>
                -{formatPrice(invoice.discount, lang, invoice.currency)}
              </span>
            </div>
          )}
          {invoice.shippingFee > 0 && (
            <div className="flex justify-between text-[#6b6862]">
              <span>{labels.shipping}</span>
              <span>
                {formatPrice(invoice.shippingFee, lang, invoice.currency)}
              </span>
            </div>
          )}
          {invoice.taxAmount > 0 && (
            <div className="flex justify-between text-[#6b6862]">
              <span>
                {labels.tax} ({invoice.taxRate}%)
              </span>
              <span>
                {formatPrice(invoice.taxAmount, lang, invoice.currency)}
              </span>
            </div>
          )}
          <Separator />
          <div
            className="flex justify-between text-base font-bold"
            style={{ color: accent }}
          >
            <span>{labels.finalAmount}</span>
            <span>{formatPrice(invoice.total, lang, invoice.currency)}</span>
          </div>
        </div>
      </div>

      {(invoice.notes || invoice.design.paymentInstructions) && (
        <div className="mt-8 grid gap-4 border-t border-[#efede8] pt-6 text-xs sm:grid-cols-2">
          {invoice.notes && (
            <div className="space-y-1">
              <p className="font-semibold uppercase text-[#6b6862]">
                {labels.notes}
              </p>
              <p className="whitespace-pre-line text-[#141413]">
                {invoice.notes}
              </p>
            </div>
          )}
          {invoice.design.paymentInstructions && (
            <div className="space-y-1">
              <p className="font-semibold uppercase text-[#6b6862]">
                {labels.paymentInstructions}
              </p>
              <p className="whitespace-pre-line text-[#141413]">
                {invoice.design.paymentInstructions}
              </p>
            </div>
          )}
        </div>
      )}

      {invoice.design.footerText && (
        <p className="mt-10 border-t border-[#efede8] pt-4 text-center text-xs text-[#6b6862]">
          {invoice.design.footerText}
        </p>
      )}
    </div>
  );
}
