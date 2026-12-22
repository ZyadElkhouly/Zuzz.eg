import { listAdminCustomers } from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const [data, settings] = await Promise.all([
    listAdminCustomers({ page: 1, limit: 15 }),
    getStoreSettings(),
  ]);

  return (
    <AdminCustomersClient
      initialCustomers={data.items}
      initialTotalPages={data.totalPages}
      currency={settings.currency}
    />
  );
}
