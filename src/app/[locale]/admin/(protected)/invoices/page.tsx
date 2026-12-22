import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { listAdminInvoices } from "@/lib/services/invoice.service";
import {
  listAdminCustomers,
  listAdminProducts,
} from "@/lib/services/admin.service";
import { getStoreSettings } from "@/lib/services/store.service";
import { getEffectivePrice } from "@/lib/utils/format";
import { AdminInvoicesClient } from "@/components/admin/AdminInvoicesClient";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  try {
    await requireAdminPermission("invoices:read");
  } catch {
    const commonT = await getTranslations("admin.common");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {commonT("accessDenied")}
      </div>
    );
  }

  const [invoicesData, productsData, customersData, settings] =
    await Promise.all([
      listAdminInvoices({ page: 1, limit: 15 }),
      listAdminProducts({ page: 1, limit: 50, status: "active" }),
      listAdminCustomers({ page: 1, limit: 50 }),
      getStoreSettings(),
    ]);

  return (
    <AdminInvoicesClient
      initialInvoices={invoicesData.items}
      initialTotalPages={invoicesData.totalPages}
      catalogProducts={productsData.items.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        price: getEffectivePrice(p.price, p.discountPrice),
      }))}
      customers={customersData.items.map((c) => ({
        id: c.id,
        customerCode: c.customerCode,
        fullName: c.fullName,
        phone: c.phone,
        email: c.email,
        city: c.city,
        address: c.address,
      }))}
      settings={settings}
    />
  );
}
