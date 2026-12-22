import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import {
  getAdminOverviewAnalytics,
  type DateRangePreset,
} from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("dashboard:view");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const range = (sp.get("range") || "30d") as DateRangePreset;
  const from = sp.get("from") || undefined;
  const to = sp.get("to") || undefined;

  try {
    const data = await getAdminOverviewAnalytics(range, from, to);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
