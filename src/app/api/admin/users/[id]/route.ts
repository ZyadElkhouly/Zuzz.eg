import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { isAdminRole } from "@/lib/auth/permissions";
import {
  createSessionToken,
  getCurrentSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { updateAdminUserCredentials } from "@/lib/services/admin.service";
import { adminUserUpdateSchema } from "@/lib/validators/admin";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const currentSession = await getCurrentSession();

  if (!currentSession || !isAdminRole(currentSession.role)) {
    return NextResponse.json(
      { error: "Unauthorized: admin authentication required" },
      { status: 401 }
    );
  }

  let activeSession = currentSession;
  if (currentSession.userId !== id) {
    const auth = await guardAdminApi("settings:manage");
    if (!auth.ok) return auth.response;
    activeSession = auth.session;
  }

  const body = await request.json();
  const parsed = adminUserUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const updated = await updateAdminUserCredentials(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const response = NextResponse.json({ user: updated });

    if (updated.id === activeSession.userId) {
      const token = createSessionToken({
        userId: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
      });

      const isHttps =
        request.nextUrl.protocol === "https:" ||
        request.headers.get("x-forwarded-proto") === "https";

      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_ALREADY_IN_USE") {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }
    console.error("PATCH /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
