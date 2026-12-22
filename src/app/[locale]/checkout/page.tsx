import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getStoreSettings } from "@/lib/services/store.service";
import { buildPageMetadata } from "@/lib/seo";
import { CheckoutFormClient } from "@/components/checkout/CheckoutFormClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return buildPageMetadata({
    locale,
    path: "/checkout",
    title: t("title"),
    description: t("subtitle"),
    noIndex: true,
  });
}

export default async function CheckoutPage() {
  const settings = await getStoreSettings().catch(() => ({
    currency: "SAR",
    defaultShippingFee: 25,
    freeShippingThreshold: 350,
  }));

  return (
    <CheckoutFormClient
      currency={settings.currency}
      defaultShippingFee={settings.defaultShippingFee}
      freeShippingThreshold={settings.freeShippingThreshold}
    />
  );
}
