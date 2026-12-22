import { getAdminOverviewAnalytics } from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminOverviewClient } from "@/components/admin/AdminOverviewClient";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [data, settings] = await Promise.all([
    getAdminOverviewAnalytics("30d"),
    getStoreSettings(),
  ]);

  return <AdminOverviewClient initialData={data} currency={settings.currency} />;
}
