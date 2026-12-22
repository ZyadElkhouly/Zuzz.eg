import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { updateOrderAdminSchema } from "@/lib/validators/admin";
import { updateAdminOrder } from "@/lib/services/admin.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await guardAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  try {
    const { orderNumber } = await context.params;
    const body = await request.json();
    const parsed = updateOrderAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await updateAdminOrder(
      orderNumber,
      parsed.data,
      auth.session.name
    );
    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ orderNumber: updated.orderNumber, status: updated.status });
  } catch (error) {
    console.error("PATCH /api/admin/orders/[orderNumber] error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
