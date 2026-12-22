"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Checkbox, toast } from "@heroui/react";
import {
  ADMIN_PERMISSIONS,
  type AdminPermission,
  type RolePermissionMatrix,
} from "@/lib/auth/permissions";

export function AdminPermissionsClient({
  initialMatrix,
}: {
  initialMatrix: RolePermissionMatrix;
}) {
  const t = useTranslations("admin.permissions");
  const rolesT = useTranslations("admin.roles");
  const commonT = useTranslations("admin.common");

  const [adminPerms, setAdminPerms] = useState<AdminPermission[]>(
    initialMatrix.admin
  );
  const [staffPerms, setStaffPerms] = useState<AdminPermission[]>(
    initialMatrix.staff
  );
  const [isSaving, setIsSaving] = useState(false);

  const toggle = (
    role: "admin" | "staff",
    perm: AdminPermission,
    checked: boolean
  ) => {
    const setter = role === "admin" ? setAdminPerms : setStaffPerms;
    setter((prev) =>
      checked ? Array.from(new Set([...prev, perm])) : prev.filter((p) => p !== perm)
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin: adminPerms, staff: staffPerms }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(t("saved"));
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          {t("superAdminNote")}
        </p>
      </div>

      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3 text-start">Permission</th>
                <th className="px-4 py-3 text-center">
                  {rolesT("super_admin")}
                </th>
                <th className="px-4 py-3 text-center">{rolesT("admin")}</th>
                <th className="px-4 py-3 text-center">{rolesT("staff")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {ADMIN_PERMISSIONS.map((perm) => (
                <tr key={perm}>
                  <td className="px-4 py-3 font-mono text-xs">{perm}</td>
                  <td className="px-4 py-3 text-center">
                    <Checkbox isSelected isDisabled />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Checkbox
                      isSelected={adminPerms.includes(perm)}
                      onChange={(c) => toggle("admin", perm, c)}
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Checkbox
                      isSelected={staffPerms.includes(perm)}
                      onChange={(c) => toggle("staff", perm, c)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Button variant="primary" isDisabled={isSaving} onPress={handleSave}>
        {t("save")}
      </Button>
    </div>
  );
}
