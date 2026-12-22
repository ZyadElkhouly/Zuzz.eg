import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import {
  listAdminCategories,
  listAdminProducts,
} from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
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

  const [productsData, categories, settings] = await Promise.all([
    listAdminProducts({ page: 1, limit: 15 }),
    listAdminCategories(),
    getStoreSettings(),
  ]);

  return (
    <AdminProductsClient
      initialProducts={productsData.items}
      initialTotalPages={productsData.totalPages}
      initialCategories={categories}
      currency={settings.currency}
    />
  );
}
