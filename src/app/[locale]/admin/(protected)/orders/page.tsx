import { listAdminOrders } from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const [data, settings] = await Promise.all([
    listAdminOrders({ page: 1, limit: 15 }),
    getStoreSettings(),
  ]);

  return (
    <AdminOrdersClient
      initialOrders={data.items}
      initialTotalPages={data.totalPages}
      currency={settings.currency}
    />
  );
}
