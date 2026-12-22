import type { Metadata } from "next";
import { getPublicInvoiceBySlug } from "@/lib/services/invoice.service";
import { buildPageMetadata } from "@/lib/seo";
import { PublicInvoiceClient } from "@/components/invoices/PublicInvoiceClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  return buildPageMetadata({
    locale,
    path: `/invoices/${slug}`,
    title: `Invoice ${slug}`,
    description: "Electronic invoice",
    noIndex: true,
  });
}

export default async function PublicInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token } = await searchParams;
  const invoice = await getPublicInvoiceBySlug(slug, token).catch(() => null);

  return <PublicInvoiceClient invoice={invoice} token={token} />;
}
