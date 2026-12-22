import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { adminCategorySchema } from "@/lib/validators/admin";
import {
  createAdminCategory,
  listAdminCategories,
} from "@/lib/services/admin.service";

export async function GET() {
  const auth = await guardAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const categories = await listAdminCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = adminCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const created = await createAdminCategory(parsed.data);
  return NextResponse.json({ id: created._id.toString() }, { status: 201 });
}
