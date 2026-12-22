"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, X } from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Drawer,
  Input,
  Label,
  toast,
} from "@heroui/react";
import { useRouter } from "@/i18n/navigation";
import type { AdminUserRow } from "@/lib/services/admin.service";

export function AdminUsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: AdminUserRow[];
  currentUserId: string;
}) {
  const t = useTranslations("admin.users");
  const rolesT = useTranslations("admin.roles");
  const commonT = useTranslations("admin.common");
  const locale = useLocale() as "en" | "ar";
  const router = useRouter();

  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const openEdit = (user: AdminUserRow) => {
    setEditingUser(user);
    setEmail(user.email);
    setPassword("");
  };

  const closeEdit = () => {
    setEditingUser(null);
    setEmail("");
    setPassword("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail) {
      toast.danger(t("invalidInput"));
      return;
    }

    if (trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      toast.danger(t("passwordMinLength"));
      return;
    }

    const payload: { email?: string; password?: string } = {};
    if (trimmedEmail !== editingUser.email) {
      payload.email = trimmedEmail;
    }
    if (trimmedPassword.length > 0) {
      payload.password = trimmedPassword;
    }

    if (!payload.email && !payload.password) {
      closeEdit();
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 409) {
        toast.danger(t("emailInUse"));
        return;
      }

      if (!res.ok) {
        toast.danger(t("invalidInput"));
        return;
      }

      const data = (await res.json()) as { user: AdminUserRow };
      setUsers((prev) =>
        prev.map((u) => (u.id === data.user.id ? data.user : u))
      );
      toast.success(t("updatedSuccess"));
      closeEdit();
      if (data.user.id === currentUserId) {
        router.refresh();
      }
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
      </div>

      <Card className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3 text-start">{t("name")}</th>
                <th className="px-4 py-3 text-start">{t("email")}</th>
                <th className="px-4 py-3 text-start">{t("role")}</th>
                <th className="px-4 py-3 text-start">{t("status")}</th>
                <th className="px-4 py-3 text-end">{t("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>{user.name}</span>
                      {user.id === currentUserId && (
                        <Chip size="sm" variant="soft" color="accent">
                          <Chip.Label>{t("you")}</Chip.Label>
                        </Chip>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                    {user.email}
                  </td>
                  <td className="px-4 py-3">
                    <Chip size="sm" variant="soft">
                      <Chip.Label>{rolesT(user.role)}</Chip.Label>
                    </Chip>
                  </td>
                  <td className="px-4 py-3">
                    <Chip
                      size="sm"
                      variant="soft"
                      color={user.isActive ? "success" : "danger"}
                    >
                      <Chip.Label>
                        {user.isActive ? t("active") : t("inactive")}
                      </Chip.Label>
                    </Chip>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onPress={() => openEdit(user)}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{t("edit")}</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Drawer.Root
        isOpen={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) closeEdit();
        }}
      >
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "left" : "right"}>
            <Drawer.Dialog className="w-full max-w-md bg-[var(--bg-surface)] p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{t("editTitle")}</h2>
                  {editingUser && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      {editingUser.name} ({rolesT(editingUser.role)})
                    </p>
                  )}
                </div>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={closeEdit}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>{t("email")}</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>{t("newPassword")}</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("passwordPlaceholder")}
                    fullWidth
                  />
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("passwordHint")}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    onPress={closeEdit}
                    isDisabled={isSaving}
                  >
                    {commonT("cancel")}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isDisabled={isSaving}
                  >
                    {t("save")}
                  </Button>
                </div>
              </form>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
