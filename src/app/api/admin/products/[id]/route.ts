import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminProductSchema } from "@/lib/validators/admin";
import {
  deleteOrArchiveProduct,
  updateAdminProduct,
} from "@/lib/services/admin.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await updateAdminProduct(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ id: updated._id.toString() });
  } catch (error) {
    console.error("PATCH /api/admin/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const hard = request.nextUrl.searchParams.get("hard") === "true";
  const result = await deleteOrArchiveProduct(id, hard);
  if (!result) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
