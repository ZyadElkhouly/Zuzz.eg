import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { deleteAdminExpense } from "@/lib/services/admin.service";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("finance:write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  await deleteAdminExpense(id);
  return NextResponse.json({ ok: true });
}
