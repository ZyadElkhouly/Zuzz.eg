import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  getActiveCategories,
  getFeaturedProducts,
  getStoreSettings,
} from "@/lib/services/store.service";
import { pickLocale } from "@/lib/utils/format";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/types/storefront";
import { ProductCard } from "@/components/storefront/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const brandT = await getTranslations({ locale, namespace: "brand" });
  return buildPageMetadata({
    locale,
    path: "/",
    title: `${brandT("name")} — ${t("heroTitle")}`,
    description: t("heroSubtitle"),
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations("home");
  const ArrowIcon = locale === "ar" ? ArrowLeft : ArrowRight;

  const [categories, featuredProducts, settings] = await Promise.all([
    getActiveCategories().catch(() => []),
    getFeaturedProducts(4).catch(() => []),
    getStoreSettings().catch(() => ({ currency: "SAR" })),
  ]);

  return (
    <div>
      {/* Editorial Hero */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="atelier-container grid items-center gap-10 py-12 md:grid-cols-12 md:py-20">
          <div className="space-y-6 md:col-span-6">
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--ink-muted)] uppercase">
              {t("heroEyebrow")}
            </p>
            <h1
              className={`text-4xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-6xl ${
                locale === "ar" ? "leading-[1.35]" : "lg:leading-[1.12]"
              }`}
            >
              {t("heroTitle")}
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[var(--ink-muted)]">
              {t("heroSubtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/shop"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--ink-primary)] px-7 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <span>{t("shopCollection")}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex h-11 items-center rounded-full border border-[var(--border-hairline)] bg-transparent px-7 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-black/5"
              >
                {t("ourStory")}
              </Link>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-neutral-100">
              <Image
                src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80"
                alt={t("heroTitle")}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="atelier-container py-16 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                {t("categoriesEyebrow")}
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("categoriesTitle")}
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)] hover:underline"
            >
              <span>{t("viewAll")}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group block"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-neutral-100">
                  {cat.image && (
                    <Image
                      src={cat.image}
                      alt={pickLocale(cat.name, locale)}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <h3 className="text-lg font-semibold">
                      {pickLocale(cat.name, locale)}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="atelier-container py-8 md:py-12">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                {t("featuredEyebrow")}
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("featuredTitle")}
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)] hover:underline"
            >
              <span>{t("viewAll")}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={settings.currency}
              />
            ))}
          </div>
        </section>
      )}

      {/* Brand Values */}
      <section className="atelier-container py-16">
        <h2 className="mb-8 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("valuesTitle")}
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="card__content space-y-3">
              <Sparkles className="h-5 w-5 text-[var(--ink-primary)]" />
              <h3 className="text-base font-semibold">{t("value1Title")}</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                {t("value1Desc")}
              </p>
            </div>
          </div>
          <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="card__content space-y-3">
              <ShieldCheck className="h-5 w-5 text-[var(--ink-primary)]" />
              <h3 className="text-base font-semibold">{t("value2Title")}</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                {t("value2Desc")}
              </p>
            </div>
          </div>
          <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="card__content space-y-3">
              <Truck className="h-5 w-5 text-[var(--ink-primary)]" />
              <h3 className="text-base font-semibold">{t("value3Title")}</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                {t("value3Desc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Concierge CTA */}
      <section className="atelier-container">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 md:flex-row md:items-center md:p-12">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              {t("ctaTitle")}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              {t("ctaSubtitle")}
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-[var(--ink-primary)] px-7 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            {t("ctaButton")}
          </Link>
        </div>
      </section>
    </div>
  );
}
