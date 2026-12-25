import { getLocale, getTranslations } from "next-intl/server";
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
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      ),
    },
    {
      name: "Facebook",
      url: settings?.facebookUrl?.trim() || "",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      ),
    },
    {
      name: "TikTok",
      url: settings?.tiktokUrl?.trim() || "",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      ),
    },
    {
      name: "WhatsApp",
      url: settings?.whatsappUrl?.trim() || "",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      ),
    },
    {
      name: "YouTube",
      url: settings?.youtubeUrl?.trim() || "",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3v6z" />
        </svg>
      ),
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
