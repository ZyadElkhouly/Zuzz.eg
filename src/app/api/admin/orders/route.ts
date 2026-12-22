import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { listAdminOrders } from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("orders:read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  try {
    const result = await listAdminOrders({
      q: sp.get("q") || undefined,
      status: sp.get("status") || "all",
      from: sp.get("from") || undefined,
      to: sp.get("to") || undefined,
      page: Number(sp.get("page") || 1),
      limit: Number(sp.get("limit") || 15),
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/admin/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}
