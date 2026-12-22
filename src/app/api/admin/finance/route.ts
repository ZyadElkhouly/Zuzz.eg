import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import {
  getFinancialReport,
  type DateRangePreset,
} from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("finance:read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const range = (sp.get("range") || "30d") as DateRangePreset;
  const from = sp.get("from") || undefined;
  const to = sp.get("to") || undefined;

  const report = await getFinancialReport(range, from, to);
  return NextResponse.json(report);
}
