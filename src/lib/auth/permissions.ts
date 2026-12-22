import type { UserRole } from "@/models/User";

export const ADMIN_PERMISSIONS = [
  "dashboard:view",
  "orders:read",
  "orders:write",
  "products:read",
  "products:write",
  "customers:read",
  "customers:write",
  "finance:read",
  "finance:write",
  "invoices:read",
  "invoices:write",
  "settings:manage",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export type RolePermissionMatrix = Record<
  "super_admin" | "admin" | "staff",
  AdminPermission[]
>;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionMatrix = {
  super_admin: [...ADMIN_PERMISSIONS],
  admin: [
    "dashboard:view",
    "orders:read",
    "orders:write",
    "products:read",
    "products:write",
    "customers:read",
    "customers:write",
    "finance:read",
    "finance:write",
    "invoices:read",
    "invoices:write",
  ],
  staff: [
    "dashboard:view",
    "orders:read",
    "orders:write",
    "customers:read",
  ],
};

export function isAdminRole(role: UserRole | string): role is "super_admin" | "admin" | "staff" {
  return role === "super_admin" || role === "admin" || role === "staff";
}

export function resolveRolePermissions(
  customMatrix?: Record<string, string[]> | null
): RolePermissionMatrix {
  if (!customMatrix) return DEFAULT_ROLE_PERMISSIONS;
  return {
    super_admin: [...ADMIN_PERMISSIONS],
    admin: Array.isArray(customMatrix.admin)
      ? (customMatrix.admin.filter((p): p is AdminPermission =>
          (ADMIN_PERMISSIONS as readonly string[]).includes(p)
        ))
      : DEFAULT_ROLE_PERMISSIONS.admin,
    staff: Array.isArray(customMatrix.staff)
      ? (customMatrix.staff.filter((p): p is AdminPermission =>
          (ADMIN_PERMISSIONS as readonly string[]).includes(p)
        ))
      : DEFAULT_ROLE_PERMISSIONS.staff,
  };
}

export function hasPermission(
  role: UserRole | string,
  permission: AdminPermission,
  customMatrix?: Record<string, string[]> | null
): boolean {
  if (!isAdminRole(role)) return false;
  if (role === "super_admin") return true;
  const matrix = resolveRolePermissions(customMatrix);
  return matrix[role].includes(permission);
}
