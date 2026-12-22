import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  getProductBySlug,
  getRelatedProducts,
  getStoreSettings,
} from "@/lib/services/store.service";
import { pickLocale } from "@/lib/utils/format";
import { buildPageMetadata } from "@/lib/seo";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { Locale } from "@/lib/types/storefront";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return buildPageMetadata({
    locale,
    path: `/products/${slug}`,
    title: pickLocale(product.name, locale),
    description: pickLocale(product.description, locale).slice(0, 160),
    image: product.images[0],
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  const t = await getTranslations("product");
  const BackArrow = locale === "ar" ? ArrowRight : ArrowLeft;

  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings().catch(() => ({
      currency: "SAR",
      freeShippingThreshold: 350,
    })),
  ]);

  if (!product) {
    notFound();
  }

  const related = product.category
    ? await getRelatedProducts(product.category.id, product.id, 4).catch(
        () => []
      )
    : [];

  return (
    <div className="atelier-container py-8 md:py-12">
      <div className="mb-6">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          <BackArrow className="h-3.5 w-3.5" />
          <span>{t("backToShop")}</span>
        </Link>
      </div>

      <ProductDetailClient
        product={product}
        currency={settings.currency}
        freeShippingThreshold={settings.freeShippingThreshold}
      />

      {related.length > 0 && (
        <section className="mt-20 border-t border-[var(--border-hairline)] pt-12">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">
            {t("relatedTitle")}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                currency={settings.currency}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
