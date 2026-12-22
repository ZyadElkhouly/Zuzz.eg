import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminProductSchema } from "@/lib/validators/admin";
import {
  createAdminProduct,
  listAdminProducts,
} from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  const auth = await guardAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const result = await listAdminProducts({
    q: sp.get("q") || undefined,
    category: sp.get("category") || "all",
    status: sp.get("status") || "all",
    page: Number(sp.get("page") || 1),
    limit: Number(sp.get("limit") || 15),
  });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = adminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await createAdminProduct(parsed.data);
    return NextResponse.json({ id: created._id.toString() }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product (check SKU/slug uniqueness)" },
      { status: 400 }
    );
  }
}
