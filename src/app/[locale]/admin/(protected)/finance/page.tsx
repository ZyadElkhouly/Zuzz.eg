import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { getFinancialReport } from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminFinanceClient } from "@/components/admin/AdminFinanceClient";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  try {
    await requireAdminPermission("finance:read");
  } catch {
    const commonT = await getTranslations("admin.common");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {commonT("accessDenied")}
      </div>
    );
  }

  const [report, settings] = await Promise.all([
    getFinancialReport("30d"),
    getStoreSettings(),
  ]);

  return (
    <AdminFinanceClient initialReport={report} currency={settings.currency} />
  );
}
