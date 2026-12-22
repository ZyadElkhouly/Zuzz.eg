import type { Metadata } from "next";
import { getOrderByNumber, getStoreSettings } from "@/lib/services/store.service";
import { buildPageMetadata } from "@/lib/seo";
import { OrderConfirmationClient } from "@/components/checkout/OrderConfirmationClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}): Promise<Metadata> {
  const { locale, orderNumber } = await params;
  return buildPageMetadata({
    locale,
    path: `/orders/${orderNumber}`,
    title: `Order #${orderNumber}`,
    description: "Order confirmation details",
    noIndex: true,
  });
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  const [order, settings] = await Promise.all([
    getOrderByNumber(orderNumber).catch(() => null),
    getStoreSettings().catch(() => ({ currency: "SAR" })),
  ]);

  return (
    <OrderConfirmationClient order={order} currency={settings.currency} />
  );
}
