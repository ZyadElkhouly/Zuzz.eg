import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminRole } from "@/lib/auth/permissions";
import { getRolePermissionsConfig } from "@/lib/services/admin.service";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export default async function ProtectedAdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getCurrentSession();

  if (!session || !isAdminRole(session.role)) {
    redirect(`/${locale}/admin/login`);
  }

  const matrix = await getRolePermissionsConfig();
  const permissions = matrix[session.role];

  return (
    <AdminShell
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
      }}
      permissions={permissions}
    >
      {children}
    </AdminShell>
  );
}
