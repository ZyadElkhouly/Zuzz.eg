import { getTranslations } from "next-intl/server";
import { requireAdminPermission } from "@/lib/auth/session";
import { listAdminUsers } from "@/lib/services/admin.service";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  let currentUserId = "";
  try {
    const session = await requireAdminPermission("settings:manage");
    currentUserId = session.userId;
  } catch {
    const commonT = await getTranslations("admin.common");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {commonT("accessDenied")}
      </div>
    );
  }

  const users = await listAdminUsers();
  return <AdminUsersClient initialUsers={users} currentUserId={currentUserId} />;
}
