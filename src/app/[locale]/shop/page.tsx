import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  getActiveCategories,
  getProducts,
  getStoreSettings,
} from "@/lib/services/store.service";
import { buildPageMetadata } from "@/lib/seo";
import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "shop" });
  return buildPageMetadata({
    locale,
    path: "/shop",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
    size?: string;
    color?: string;
    inStock?: string;
  }>;
}) {
  const sp = await searchParams;
  const initialCategory = sp.category || "all";
  const initialQuery = sp.q || "";
  const initialSize = sp.size || "all";
  const initialColor = sp.color || "all";
  const initialInStock = sp.inStock === "true";
  const initialSort =
    sp.sort === "featured" || sp.sort === "price-asc" || sp.sort === "price-desc"
      ? sp.sort
      : "newest";

  const [categories, initialData, settings] = await Promise.all([
    getActiveCategories().catch(() => []),
    getProducts({
      category: initialCategory,
      q: initialQuery || undefined,
      size: initialSize !== "all" ? initialSize : undefined,
      color: initialColor !== "all" ? initialColor : undefined,
      sort: initialSort,
      inStock: initialInStock,
      page: 1,
      limit: 12,
    }).catch(() => ({
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 1,
    })),
    getStoreSettings().catch(() => ({ currency: "SAR" })),
  ]);

  return (
    <ShopCatalogClient
      initialProducts={initialData.items}
      initialTotal={initialData.total}
      initialTotalPages={initialData.totalPages}
      categories={categories}
      initialCategory={initialCategory}
      initialQuery={initialQuery}
      initialSort={initialSort}
      initialSize={initialSize}
      initialColor={initialColor}
      initialInStock={initialInStock}
      currency={settings.currency}
    />
  );
}
