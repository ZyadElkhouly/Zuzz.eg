import "server-only";
import PDFDocument from "pdfkit";
import type { InvoiceDTO } from "@/lib/services/invoice.service";

export async function generateInvoicePdfBuffer(
  invoice: InvoiceDTO
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const accent = invoice.design.accentColor || "#141413";

    // Header
    doc
      .fillColor(accent)
      .fontSize(20)
      .text(invoice.design.storeName || "ATELIER", 50, 50);

    if (invoice.design.storeContact) {
      doc
        .fillColor("#666666")
        .fontSize(9)
        .text(invoice.design.storeContact, 50, 76);
    }

    doc
      .fillColor(accent)
      .fontSize(18)
      .text(invoice.design.invoiceTitle || "INVOICE", 350, 50, {
        align: "right",
      });

    doc
      .fillColor("#444444")
      .fontSize(9)
      .text(`No: ${invoice.invoiceNumber}`, 350, 74, { align: "right" })
      .text(
        `Date: ${new Date(invoice.issuedAt).toISOString().slice(0, 10)}`,
        350,
        88,
        { align: "right" }
      )
      .text(`Status: ${invoice.status.toUpperCase()}`, 350, 102, {
        align: "right",
      });

    // Divider
    doc
      .moveTo(50, 125)
      .lineTo(545, 125)
      .strokeColor("#E5E5E5")
      .stroke();

    // Bill To
    doc
      .fillColor("#888888")
      .fontSize(8)
      .text("BILL TO", 50, 140)
      .fillColor("#141413")
      .fontSize(11)
      .text(invoice.customerName, 50, 154)
      .fontSize(9)
      .fillColor("#555555")
      .text(`Code: ${invoice.customerCode}`, 50, 170)
      .text(`Phone: ${invoice.customerPhone}`, 50, 184)
      .text(
        `${invoice.city}${invoice.customerAddress ? ` — ${invoice.customerAddress}` : ""}`,
        50,
        198
      );

    // Table Header
    let y = 235;
    doc
      .rect(50, y, 495, 22)
      .fillColor("#F5F5F4")
      .fill();

    doc
      .fillColor("#141413")
      .fontSize(9)
      .text("Item / SKU", 58, y + 7)
      .text("Qty", 320, y + 7, { width: 45, align: "right" })
      .text("Unit Price", 375, y + 7, { width: 75, align: "right" })
      .text("Total", 460, y + 7, { width: 77, align: "right" });

    y += 28;

    for (const item of invoice.items) {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      doc
        .fillColor("#141413")
        .fontSize(9)
        .text(`${item.description} (${item.sku})`, 58, y, { width: 255 })
        .text(String(item.quantity), 320, y, { width: 45, align: "right" })
        .text(`${item.unitPrice.toFixed(2)} ${invoice.currency}`, 375, y, {
          width: 75,
          align: "right",
        })
        .text(`${item.lineTotal.toFixed(2)} ${invoice.currency}`, 460, y, {
          width: 77,
          align: "right",
        });

      y += 22;
      doc
        .moveTo(50, y - 4)
        .lineTo(545, y - 4)
        .strokeColor("#F0F0F0")
        .stroke();
    }

    // Totals
    y += 14;
    const drawSummaryRow = (label: string, val: string, bold = false) => {
      doc
        .fillColor(bold ? accent : "#555555")
        .fontSize(bold ? 11 : 9)
        .text(label, 340, y, { width: 110, align: "right" })
        .text(val, 460, y, { width: 77, align: "right" });
      y += bold ? 20 : 16;
    };

    drawSummaryRow(
      "Subtotal",
      `${invoice.subtotal.toFixed(2)} ${invoice.currency}`
    );
    if (invoice.discount > 0) {
      drawSummaryRow(
        "Discount",
        `-${invoice.discount.toFixed(2)} ${invoice.currency}`
      );
    }
    if (invoice.shippingFee > 0) {
      drawSummaryRow(
        "Shipping",
        `${invoice.shippingFee.toFixed(2)} ${invoice.currency}`
      );
    }
    if (invoice.taxAmount > 0) {
      drawSummaryRow(
        `Tax (${invoice.taxRate}%)`,
        `${invoice.taxAmount.toFixed(2)} ${invoice.currency}`
      );
    }
    drawSummaryRow(
      "Total",
      `${invoice.total.toFixed(2)} ${invoice.currency}`,
      true
    );

    if (invoice.notes) {
      y += 16;
      doc
        .fillColor("#888888")
        .fontSize(8)
        .text("NOTES", 50, y)
        .fillColor("#444444")
        .fontSize(9)
        .text(invoice.notes, 50, y + 12, { width: 495 });
      y += 38;
    }

    if (invoice.design.paymentInstructions) {
      y += 8;
      doc
        .fillColor("#888888")
        .fontSize(8)
        .text("PAYMENT INSTRUCTIONS", 50, y)
        .fillColor("#444444")
        .fontSize(9)
        .text(invoice.design.paymentInstructions, 50, y + 12, { width: 495 });
    }

    if (invoice.design.footerText) {
      doc
        .fillColor("#888888")
        .fontSize(8)
        .text(invoice.design.footerText, 50, 770, {
          width: 495,
          align: "center",
        });
    }

    doc.end();
  });
}
