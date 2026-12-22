import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { listAdminCustomers } from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("customers:read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const result = await listAdminCustomers({
    q: sp.get("q") || undefined,
    page: Number(sp.get("page") || 1),
    limit: Number(sp.get("limit") || 15),
  });
  return NextResponse.json(result);
}
