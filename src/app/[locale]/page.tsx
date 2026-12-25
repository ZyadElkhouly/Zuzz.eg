import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  getFeaturedProducts,
  getProducts,
  getStoreSettings,
} from "@/lib/services/store.service";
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

  const [featuredProducts, newArrivalsData, allSneakersData, settings] =
    await Promise.all([
      getFeaturedProducts(4).catch(() => []),
      getProducts({
        sort: "newest",
        inStock: false,
        page: 1,
        limit: 4,
      }).catch(() => ({ items: [] })),
      getProducts({
        sort: "featured",
        inStock: false,
        page: 1,
        limit: 8,
      }).catch(() => ({ items: [] })),
      getStoreSettings().catch(() => ({ currency: "SAR" })),
    ]);

  const newArrivals = newArrivalsData.items;
  const allSneakers = allSneakersData.items;
  const heroImage =
    featuredProducts[0]?.images[0] ||
    newArrivals[0]?.images[0] ||
    "/images/hero-bg.jpg";

  return (
    <div className="bg-transparent">
      {/* Minimal Editorial Sneaker Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border-hairline)] bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-white/50 to-white/90"
        />
        <div className="atelier-container relative grid items-center gap-10 py-12 md:grid-cols-12 md:py-20">
          <div className="space-y-6 md:col-span-6">
            <p className="text-xs font-semibold tracking-[0.22em] text-[var(--ink-muted)] uppercase">
              {t("heroEyebrow")}
            </p>
            <h1
              className={`text-4xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-6xl ${
                locale === "ar" ? "leading-[1.3]" : "lg:leading-[1.06]"
              }`}
            >
              {t("heroTitle")}
            </h1>
            <p className="max-w-md text-base leading-relaxed text-[var(--ink-muted)]">
              {t("heroSubtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--ink-primary)] px-8 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <span>{t("shopCollection")}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?sort=newest"
                className="inline-flex h-12 items-center rounded-full border border-[var(--border-hairline)] bg-white px-7 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-neutral-50"
              >
                {t("newArrivalsCta")}
              </Link>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-[var(--bg-subtle)]">
              <Image
                src={heroImage}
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

      {/* Featured Collection */}
      {featuredProducts.length > 0 && (
        <section className="atelier-container py-16 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
                {t("featuredEyebrow")}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {t("featuredTitle")}
              </h2>
            </div>
            <Link
              href="/shop?sort=featured"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)] hover:underline"
            >
              <span>{t("viewAll")}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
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

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 py-16 md:py-20">
          <div className="atelier-container">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
                  {t("newArrivalsEyebrow")}
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  {t("newArrivalsTitle")}
                </h2>
              </div>
              <Link
                href="/shop?sort=newest"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)] hover:underline"
              >
                <span>{t("viewAll")}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={settings.currency}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Sneakers */}
      {allSneakers.length > 0 && (
        <section className="atelier-container py-16 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
                {t("allSneakersEyebrow")}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {t("allSneakersTitle")}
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

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {allSneakers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={settings.currency}
              />
            ))}
          </div>
        </section>
      )}

      {/* Benefits Section */}
      <section className="border-t border-[var(--border-hairline)] bg-white py-16">
        <div className="atelier-container">
          <h2 className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">
            {t("valuesTitle")}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-white p-6">
              <div className="space-y-3">
                <Truck className="h-5 w-5 text-[var(--ink-primary)]" />
                <h3 className="text-base font-semibold">{t("value1Title")}</h3>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  {t("value1Desc")}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-white p-6">
              <div className="space-y-3">
                <RefreshCw className="h-5 w-5 text-[var(--ink-primary)]" />
                <h3 className="text-base font-semibold">{t("value2Title")}</h3>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  {t("value2Desc")}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-white p-6">
              <div className="space-y-3">
                <ShieldCheck className="h-5 w-5 text-[var(--ink-primary)]" />
                <h3 className="text-base font-semibold">{t("value3Title")}</h3>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  {t("value3Desc")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
