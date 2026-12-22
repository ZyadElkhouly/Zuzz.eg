import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getStoreSettings } from "@/lib/services/store.service";
import { buildPageMetadata } from "@/lib/seo";
import { CartPageClient } from "@/components/cart/CartPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return buildPageMetadata({
    locale,
    path: "/cart",
    title: t("title"),
    description: t("emptyDescription"),
    noIndex: true,
  });
}

export default async function CartPage() {
  const settings = await getStoreSettings().catch(() => ({
    currency: "SAR",
    defaultShippingFee: 25,
    freeShippingThreshold: 350,
  }));

  return (
    <CartPageClient
      currency={settings.currency}
      defaultShippingFee={settings.defaultShippingFee}
      freeShippingThreshold={settings.freeShippingThreshold}
    />
  );
}
