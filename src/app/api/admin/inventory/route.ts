import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import {
  adjustAdminInventory,
  getAdminInventory,
} from "@/lib/services/admin.service";
import { adminInventoryAdjustSchema } from "@/lib/validators/admin";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const q = request.nextUrl.searchParams.get("q") || undefined;
  const status = request.nextUrl.searchParams.get("status") || "all";
  const data = await getAdminInventory({ q, status });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = adminInventoryAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await adjustAdminInventory(parsed.data, auth.session.name);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "NEGATIVE_STOCK") {
      return NextResponse.json(
        { error: "Stock cannot be negative" },
        { status: 400 }
      );
    }
    if (
      error instanceof Error &&
      (error.message === "PRODUCT_NOT_FOUND" || error.message === "VARIANT_NOT_FOUND")
    ) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }
    console.error("POST /api/admin/inventory error:", error);
    return NextResponse.json(
      { error: "Failed to adjust inventory" },
      { status: 500 }
    );
  }
}
