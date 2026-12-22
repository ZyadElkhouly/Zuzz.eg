import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminInvoiceSchema } from "@/lib/validators/admin";
import {
  createAdminInvoice,
  listAdminInvoices,
} from "@/lib/services/invoice.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("invoices:read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const result = await listAdminInvoices({
    q: sp.get("q") || undefined,
    paymentStatus: sp.get("paymentStatus") || "all",
    publicationStatus: sp.get("publicationStatus") || "all",
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
    includeArchived: sp.get("includeArchived") === "true",
    page: Number(sp.get("page") || 1),
    limit: Number(sp.get("limit") || 15),
  });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("invoices:write");
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = adminInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const invoice = await createAdminInvoice(parsed.data, {
      name: auth.session.name,
      role: auth.session.role,
    });
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "SLUG_TAKEN") {
      return NextResponse.json(
        { error: "Invoice slug is already in use" },
        { status: 409 }
      );
    }
    console.error("POST /api/admin/invoices error:", error);
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    );
  }
}
