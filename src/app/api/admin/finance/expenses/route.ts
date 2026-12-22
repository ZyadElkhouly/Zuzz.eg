import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminExpenseSchema } from "@/lib/validators/admin";
import { createAdminExpense } from "@/lib/services/admin.service";

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("finance:write");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = adminExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid expense data" }, { status: 400 });
  }

  const created = await createAdminExpense(parsed.data, auth.session.name);
  return NextResponse.json({ id: created._id.toString() }, { status: 201 });
}
