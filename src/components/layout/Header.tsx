"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Button, Drawer } from "@heroui/react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useCart } from "@/components/providers/CartProvider";

export function Header() {
  const t = useTranslations("nav");
  const brandT = useTranslations("brand");
  const locale = useLocale() as "en" | "ar";
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const nextLocale = locale === "ar" ? "en" : "ar";

  const handleLanguageSwitch = () => {
    router.replace(pathname, { locale: nextLocale });
  };

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/shop", label: t("shop") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="atelier-container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            className="md:hidden"
            aria-label={t("menu")}
            onPress={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.18em] text-[var(--ink-primary)] uppercase"
          >
            {brandT("name")}
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors ${
                  isActive
                    ? "font-semibold text-[var(--ink-primary)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/shop"
            aria-label={t("shop")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-black/5"
          >
            <Search className="h-4 w-4" />
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onPress={handleLanguageSwitch}
            className="gap-1.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{t("language")}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onPress={openDrawer}
            className="gap-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t("cart")}</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--ink-primary)] px-1.5 text-[11px] font-medium text-white">
              {itemCount}
            </span>
          </Button>
        </div>
      </div>

      <Drawer.Root
        isOpen={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
      >
        <Drawer.Backdrop isDismissable>
          <Drawer.Content placement={locale === "ar" ? "right" : "left"}>
            <Drawer.Dialog className="w-72 bg-[var(--bg-canvas)] p-6">
              <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <Drawer.Heading className="text-base font-semibold tracking-[0.18em] uppercase">
                  {brandT("name")}
                </Drawer.Heading>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  aria-label={t("close")}
                  onPress={() => setMobileMenuOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="mt-6 flex flex-col gap-4">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--ink-muted)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </header>
  );
}
