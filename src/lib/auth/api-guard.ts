import "server-only";
import { NextResponse } from "next/server";
import { requireAdminPermission } from "@/lib/auth/session";
import type { AdminPermission } from "@/lib/auth/permissions";
import type { SessionPayload } from "@/lib/auth/session";

export async function guardAdminApi(
  permission: AdminPermission
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  try {
    const session = await requireAdminPermission(permission);
    return { ok: true, session };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "FORBIDDEN_ADMIN") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Forbidden: insufficient role permissions" },
          { status: 403 }
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized: admin authentication required" },
        { status: 401 }
      ),
    };
  }
}
