import { NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { listAdminUsers } from "@/lib/services/admin.service";

export async function GET() {
  const auth = await guardAdminApi("settings:manage");
  if (!auth.ok) return auth.response;

  const users = await listAdminUsers();
  return NextResponse.json({ users });
}
