import { getLocale, getTranslations } from "next-intl/server";
import {
  Facebook,
  Instagram,
  MessageCircle,
  Music2,
  Youtube,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getStoreSettings } from "@/lib/services/store.service";
import { pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export async function Footer() {
  const locale = (await getLocale()) as Locale;
  const brandT = await getTranslations("brand");
  const navT = await getTranslations("nav");
  const footerT = await getTranslations("footer");
  const settings = await getStoreSettings().catch(() => null);

  const socialLinks = [
    {
      name: "Instagram",
      url: settings?.instagramUrl?.trim() || "",
      icon: <Instagram className="h-4 w-4" />,
    },
    {
      name: "Facebook",
      url: settings?.facebookUrl?.trim() || "",
      icon: <Facebook className="h-4 w-4" />,
    },
    {
      name: "TikTok",
      url: settings?.tiktokUrl?.trim() || "",
      icon: <Music2 className="h-4 w-4" />,
    },
    {
      name: "WhatsApp",
      url: settings?.whatsappUrl?.trim() || "",
      icon: <MessageCircle className="h-4 w-4" />,
    },
    {
      name: "YouTube",
      url: settings?.youtubeUrl?.trim() || "",
      icon: <Youtube className="h-4 w-4" />,
    },
  ].filter((s) => s.url.length > 0);

  return (
    <footer className="mt-24 border-t border-[var(--border-hairline)] bg-white">
      <div className="atelier-container py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <p className="text-base font-bold tracking-[0.2em] uppercase">
              {settings ? pickLocale(settings.storeName, locale) : brandT("name")}
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
              {footerT("aboutText")}
            </p>
            {settings && (
              <div className="space-y-1 pt-2 text-xs text-[var(--ink-muted)]">
                {settings.supportEmail && <p>{settings.supportEmail}</p>}
                {settings.supportPhone && (
                  <p dir="ltr" className="w-fit">
                    {settings.supportPhone}
                  </p>
                )}
                {settings.address && pickLocale(settings.address, locale) && (
                  <p>{pickLocale(settings.address, locale)}</p>
                )}
              </div>
            )}

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    title={social.name}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--ink-primary)] hover:text-white"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
              {footerT("navigation")}
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("home")}
                </Link>
              </li>
              <li>
                <Link
                  href="/shop"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("shop")}
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?sort=newest"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("newArrivals")}
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("about")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
              {footerT("customerCare")}
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/contact"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("contact")}
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="text-[var(--ink-primary)] hover:underline"
                >
                  {navT("cart")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()}{" "}
            {settings ? pickLocale(settings.storeName, locale) : brandT("name")}.{" "}
            {footerT("rights")}
          </p>
          <p>
            {settings && pickLocale(settings.tagline, locale)
              ? pickLocale(settings.tagline, locale)
              : brandT("tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
