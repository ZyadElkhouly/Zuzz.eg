"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Button, Drawer, Input } from "@heroui/react";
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const nextLocale = locale === "ar" ? "en" : "ar";

  const handleLanguageSwitch = () => {
    router.replace(pathname, { locale: nextLocale });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  };

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/shop", label: t("shop") },
    { href: "/shop?sort=newest", label: t("newArrivals") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-white/95 backdrop-blur-md">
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
            className="text-lg font-bold tracking-[0.16em] text-[var(--ink-primary)] uppercase"
          >
            {brandT("name")}
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/shop"
                  ? pathname === "/shop"
                  : false;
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
          {searchOpen ? (
            <form
              onSubmit={handleQuickSearch}
              className="hidden items-center gap-1.5 sm:flex"
            >
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-48 md:w-64"
                autoFocus
              />
              {searchTerm && (
                <Button
                  isIconOnly
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t("close")}
                  onPress={() => setSearchTerm("")}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                isIconOnly
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t("close")}
                onPress={() => setSearchOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              aria-label={t("searchPlaceholder")}
              onPress={() => setSearchOpen(true)}
              className="rounded-full text-[var(--ink-primary)]"
            >
              <Search className="h-4 w-4" />
            </Button>
          )}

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
            className="gap-2 rounded-full border-[var(--border-hairline)] bg-white text-[var(--ink-primary)]"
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
            <Drawer.Dialog className="w-72 bg-white p-6">
              <Drawer.Header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <Drawer.Heading className="text-base font-bold tracking-[0.16em] uppercase">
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
                <form onSubmit={handleQuickSearch} className="flex items-center gap-2">
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    fullWidth
                  />
                  <Button isIconOnly type="submit" variant="primary" size="sm" aria-label="Search">
                    <Search className="h-4 w-4" />
                  </Button>
                </form>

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
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--ink-muted)]"
                >
                  {t("contact")}
                </Link>
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer.Root>
    </header>
  );
}
