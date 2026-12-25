"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BarChart3,
  Boxes,
  FileText,
  Globe,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingCart,
  Store,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Breadcrumbs, Button, Chip, Drawer, Separator } from "@heroui/react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AdminPermission } from "@/lib/auth/permissions";

interface AdminShellProps {
  user: {
    name: string;
    email: string;
    role: "super_admin" | "admin" | "staff";
  };
  permissions: AdminPermission[];
  children: ReactNode;
}

export function AdminShell({ user, permissions, children }: AdminShellProps) {
  const t = useTranslations("admin");
  const navT = useTranslations("nav");
  const locale = useLocale() as "en" | "ar";
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: Array<{
    href: string;
    label: string;
    permission: AdminPermission;
    icon: ReactNode;
  }> = [
    {
      href: "/admin",
      label: t("nav.overview"),
      permission: "dashboard:view",
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      href: "/admin/orders",
      label: t("nav.orders"),
      permission: "orders:read",
      icon: <ShoppingCart className="h-4 w-4" />,
    },
    {
      href: "/admin/products",
      label: t("nav.products"),
      permission: "products:read",
      icon: <Package className="h-4 w-4" />,
    },
    {
      href: "/admin/inventory",
      label: t("nav.inventory"),
      permission: "products:read",
      icon: <Boxes className="h-4 w-4" />,
    },
    {
      href: "/admin/customers",
      label: t("nav.customers"),
      permission: "customers:read",
      icon: <Users className="h-4 w-4" />,
    },
    {
      href: "/admin/finance",
      label: t("nav.finance"),
      permission: "finance:read",
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      href: "/admin/invoices",
      label: t("nav.invoices"),
      permission: "invoices:read",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      href: "/admin/settings",
      label: t("nav.settings"),
      permission: "settings:manage",
      icon: <Settings className="h-4 w-4" />,
    },
    {
      href: "/admin/permissions",
      label: t("nav.permissions"),
      permission: "settings:manage",
      icon: <Shield className="h-4 w-4" />,
    },
    {
      href: "/admin/users",
      label: t("nav.users"),
      permission: "settings:manage",
      icon: <UserCog className="h-4 w-4" />,
    },
  ];

  const allowedNav = navItems.filter((item) =>
    permissions.includes(item.permission)
  );

  const activeNav = allowedNav.find((item) =>
    item.href === "/admin"
      ? pathname === "/admin"
      : pathname.startsWith(item.href)
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleSwitchLocale = () => {
    router.replace(pathname, { locale: locale === "ar" ? "en" : "ar" });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
              ATELIER
            </p>
            <p className="text-sm font-semibold">{t("title")}</p>
          </div>
          <Chip color="accent" variant="soft" size="sm">
            <Chip.Label>{t(`roles.${user.role}`)}</Chip.Label>
          </Chip>
        </div>

        <nav className="space-y-1">
          {allowedNav.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--ink-primary)] text-white"
                    : "text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <Separator />
        <div className="px-2 text-xs">
          <p className="font-semibold text-[var(--ink-primary)]">{user.name}</p>
          <p className="truncate text-[var(--ink-muted)]">{user.email}</p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink-primary)]"
        >
          <Store className="h-3.5 w-3.5" />
          <span>{t("nav.storefront")}</span>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          fullWidth
          onPress={handleLogout}
          className="justify-start gap-2 text-red-600"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{t("nav.logout")}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-e border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">
            {sidebarContent}
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur md:px-8">
            <div className="flex items-center gap-3">
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                className="lg:hidden"
                aria-label={navT("menu")}
                onPress={() => setDrawerOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>

              <Breadcrumbs>
                <Breadcrumbs.Item href="/admin">{t("title")}</Breadcrumbs.Item>
                {activeNav && (
                  <Breadcrumbs.Item>{activeNav.label}</Breadcrumbs.Item>
                )}
              </Breadcrumbs>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onPress={handleSwitchLocale}
                className="gap-1.5 text-xs"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{navT("language")}</span>
              </Button>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-8">{children}</main>
        </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      <Drawer.Root isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "right" : "left"}>
            <Drawer.Dialog className="w-72 bg-[var(--bg-surface)] p-2">
              <div className="flex justify-end p-2">
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => setDrawerOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {sidebarContent}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </div>
  );
}
