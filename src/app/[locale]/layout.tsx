import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/AppProviders";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { StorefrontChrome } from "@/components/layout/StorefrontChrome";
import { getStoreSettings } from "@/lib/services/store.service";
import { getAppBaseUrl } from "@/lib/seo";
import { pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const settings = await getStoreSettings().catch(() => ({
    storeName: { en: "ATELIER", ar: "أتيليه" },
    tagline: {
      en: "Contemporary Tailoring & Everyday Essentials",
      ar: "تصاميم عصرية وأساسيات أنيقة لكل يوم",
    },
  }));
  const storeName = pickLocale(settings.storeName, locale);
  const tagline = pickLocale(settings.tagline, locale);

  return {
    metadataBase: new URL(getAppBaseUrl()),
    title: {
      default: `${storeName} | ${tagline}`,
      template: `%s | ${storeName}`,
    },
    description: tagline,
    openGraph: {
      siteName: storeName,
      locale: locale === "ar" ? "ar_SA" : "en_US",
      type: "website",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "en" | "ar")) {
    notFound();
  }

  const [messages, settings] = await Promise.all([
    getMessages(),
    getStoreSettings().catch(() => ({
      defaultShippingFee: 25,
      freeShippingThreshold: 350,
      currency: "SAR",
    })),
  ]);

  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${jakartaSans.variable} ${cairo.variable}`}
    >
      <body
        className={`min-h-screen flex flex-col ${
          locale === "ar" ? "font-[var(--font-cairo)]" : "font-[var(--font-jakarta)]"
        }`}
      >
        <NextIntlClientProvider messages={messages}>
          <AppProviders locale={locale}>
            <StorefrontChrome
              header={<Header />}
              footer={<Footer />}
              drawer={
                <CartDrawer
                  freeShippingThreshold={settings.freeShippingThreshold}
                  defaultShippingFee={settings.defaultShippingFee}
                  currency={settings.currency}
                />
              }
            >
              {children}
            </StorefrontChrome>
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
