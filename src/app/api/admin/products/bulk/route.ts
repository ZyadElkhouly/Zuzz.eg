import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { bulkProductActionSchema } from "@/lib/validators/admin";
import { bulkUpdateProducts } from "@/lib/services/admin.service";

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = bulkProductActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bulk action" }, { status: 400 });
  }

  await bulkUpdateProducts(parsed.data.ids, parsed.data.action);
  return NextResponse.json({ ok: true });
}
