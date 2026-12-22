import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  try {
    await requireAdminPermission("settings:manage");
  } catch {
    const commonT = await getTranslations("admin.common");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {commonT("accessDenied")}
      </div>
    );
  }

  const settings = await getStoreSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
