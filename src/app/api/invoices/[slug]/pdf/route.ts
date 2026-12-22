import { NextRequest, NextResponse } from "next/server";
import { getPublicInvoiceBySlug } from "@/lib/services/invoice.service";
import { generateInvoicePdfBuffer } from "@/lib/services/pdf.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const token = request.nextUrl.searchParams.get("token") || undefined;

    const invoice = await getPublicInvoiceBySlug(slug, token);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const pdfBuffer = await generateInvoicePdfBuffer(invoice);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invoice.invoiceNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/invoices/[slug]/pdf error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
