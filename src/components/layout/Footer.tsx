import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Footer() {
  const brandT = await getTranslations("brand");
  const navT = await getTranslations("nav");
  const footerT = await getTranslations("footer");

  return (
    <footer className="mt-24 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="atelier-container py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <p className="text-base font-semibold tracking-[0.2em] uppercase">
              {brandT("name")}
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
              {footerT("aboutText")}
            </p>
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
            © {new Date().getFullYear()} {brandT("name")}. {footerT("rights")}
          </p>
          <p>{brandT("tagline")}</p>
        </div>
      </div>
    </footer>
  );
}
