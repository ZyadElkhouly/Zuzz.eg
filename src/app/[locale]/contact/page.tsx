import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getStoreSettings } from "@/lib/services/store.service";
import { pickLocale } from "@/lib/utils/format";
import { buildPageMetadata } from "@/lib/seo";
import { ContactFormClient } from "@/components/storefront/ContactFormClient";
import type { Locale } from "@/lib/types/storefront";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return buildPageMetadata({
    locale,
    path: "/contact",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations("contact");
  const settings = await getStoreSettings().catch(() => ({
    supportEmail: "care@atelier-store.com",
    supportPhone: "+966 50 000 0000",
    address: {
      en: "Olaya District, Riyadh, Saudi Arabia",
      ar: "حي العليا، الرياض، المملكة العربية السعودية",
    },
  }));

  return (
    <div className="atelier-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl space-y-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
          {t("eyebrow")}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="card card--default h-fit rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <div className="card__header pb-4">
            <h2 className="card__title text-lg font-semibold">
              {t("infoTitle")}
            </h2>
          </div>
          <div className="card__content space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-[var(--ink-muted)]" />
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("emailLabel")}
                </p>
                <p className="font-medium">{settings.supportEmail}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-[var(--ink-muted)]" />
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("phoneLabel")}
                </p>
                <p className="font-medium" dir="ltr">
                  {settings.supportPhone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-[var(--ink-muted)]" />
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("addressLabel")}
                </p>
                <p className="font-medium">
                  {pickLocale(settings.address, locale)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 text-[var(--ink-muted)]" />
              <div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {t("hoursLabel")}
                </p>
                <p className="font-medium">{t("hoursValue")}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ContactFormClient />
        </div>
      </div>
    </div>
  );
}
