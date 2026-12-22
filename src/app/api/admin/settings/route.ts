import { NextRequest, NextResponse } from "next/server";
import { guardAdminApi } from "@/lib/auth/api-guard";
import { getStoreSettings } from "@/lib/services/store.service";
import { updateStoreSettingsConfig } from "@/lib/services/invoice.service";
import { storeSettingsUpdateSchema } from "@/lib/validators/admin";

export async function GET() {
  const auth = await guardAdminApi("settings:manage");
  if (!auth.ok) return auth.response;

  const settings = await getStoreSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: NextRequest) {
  const auth = await guardAdminApi("settings:manage");
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = storeSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settings = await updateStoreSettingsConfig(parsed.data, {
    name: auth.session.name,
    role: auth.session.role,
  });
  return NextResponse.json({ settings });
}
