import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { getAdminCustomerById } from "@/lib/services/admin.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await guardAdminApi("customers:read");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const data = await getAdminCustomerById(id);
  if (!data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }
  return NextResponse.json(data);
}
