import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { getAdminInventory } from "@/lib/services/admin.service";
import { AdminInventoryClient } from "@/components/admin/AdminInventoryClient";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  try {
    await requireAdminPermission("products:read");
  } catch {
    const commonT = await getTranslations("admin.common");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {commonT("accessDenied")}
      </div>
    );
  }

  const data = await getAdminInventory();
  return (
    <AdminInventoryClient
      initialItems={data.items}
      initialMovements={data.movements}
    />
  );
}
