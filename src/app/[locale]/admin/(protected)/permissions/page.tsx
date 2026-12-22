import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { getRolePermissionsConfig } from "@/lib/services/admin.service";
import { AdminPermissionsClient } from "@/components/admin/AdminPermissionsClient";

export const dynamic = "force-dynamic";

export default async function AdminPermissionsPage() {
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

  const matrix = await getRolePermissionsConfig();
  return <AdminPermissionsClient initialMatrix={matrix} />;
}
