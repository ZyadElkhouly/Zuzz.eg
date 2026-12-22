import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getRolePermissionsConfig } from "@/lib/services/admin.service";
import { isAdminRole } from "@/lib/auth/permissions";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const matrix = await getRolePermissionsConfig().catch(() => null);
  return NextResponse.json({
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
    },
    permissions: matrix ? matrix[session.role] : [],
  });
}
