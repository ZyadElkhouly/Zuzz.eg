import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminInvoiceSchema } from "@/lib/validators/admin";
import {
  archiveOrDeleteInvoice,
  changeInvoicePublication,
  updateAdminInvoice,
} from "@/lib/services/invoice.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("invoices:write");
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();

    if (
      body &&
      typeof body.publicationAction === "string" &&
      ["draft", "published", "revoked"].includes(body.publicationAction)
    ) {
      const updated = await changeInvoicePublication(
        id,
        body.publicationAction,
        { name: auth.session.name, role: auth.session.role }
      );
      if (!updated) {
        return NextResponse.json(
          { error: "Invoice not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ invoice: updated });
    }

    const parsed = adminInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await updateAdminInvoice(id, parsed.data, {
      name: auth.session.name,
      role: auth.session.role,
    });
    if (!updated) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json({ invoice: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "SLUG_TAKEN") {
      return NextResponse.json(
        { error: "Invoice slug is already in use" },
        { status: 409 }
      );
    }
    console.error("PATCH /api/admin/invoices/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update invoice" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("invoices:write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const hard = request.nextUrl.searchParams.get("hard") === "true";
  const result = await archiveOrDeleteInvoice(id, hard, {
    name: auth.session.name,
    role: auth.session.role,
  });
  if (!result) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
