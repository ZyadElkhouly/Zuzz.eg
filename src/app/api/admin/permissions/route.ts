import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { rolePermissionsSchema } from "@/lib/validators/admin";
import {
  getRolePermissionsConfig,
  updateRolePermissionsConfig,
} from "@/lib/services/admin.service";

export async function GET() {
  const auth = await guardAdminApi("settings:manage");
  if (!auth.ok) return auth.response;

  const permissions = await getRolePermissionsConfig();
  return NextResponse.json({ permissions });
}

export async function PUT(request: NextRequest) {
  const auth = await guardAdminApi("settings:manage");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = rolePermissionsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid permissions payload" }, { status: 400 });
  }

  const updated = await updateRolePermissionsConfig(parsed.data);
  return NextResponse.json({ permissions: updated });
}
