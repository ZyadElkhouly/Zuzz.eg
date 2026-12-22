import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminRefundSchema } from "@/lib/validators/admin";
import { createAdminRefund } from "@/lib/services/admin.service";

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("finance:write");
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = adminRefundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid refund data" }, { status: 400 });
    }

    const created = await createAdminRefund(parsed.data, auth.session.name);
    return NextResponse.json({ id: created._id.toString() }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "ORDER_NOT_FOUND") {
      return NextResponse.json({ error: "Order number not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to create refund" },
      { status: 500 }
    );
  }
}
