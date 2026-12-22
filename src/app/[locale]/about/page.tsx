import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return buildPageMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: t("intro"),
  });
}

export default async function AboutPage() {
  const t = await getTranslations("about");

  return (
    <div className="atelier-container py-12 md:py-20">
      <div className="grid items-center gap-12 md:grid-cols-12">
        <div className="space-y-5 md:col-span-6">
          <p className="text-xs font-semibold tracking-[0.18em] text-[var(--ink-muted)] uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            {t("intro")}
          </p>
        </div>

        <div className="md:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-neutral-100">
            <Image
              src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80"
              alt={t("title")}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-3">
        <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="card__content space-y-2">
            <h2 className="text-lg font-semibold">{t("pillar1Title")}</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              {t("pillar1Desc")}
            </p>
          </div>
        </div>
        <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="card__content space-y-2">
            <h2 className="text-lg font-semibold">{t("pillar2Title")}</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              {t("pillar2Desc")}
            </p>
          </div>
        </div>
        <div className="card card--default rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="card__content space-y-2">
            <h2 className="text-lg font-semibold">{t("pillar3Title")}</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              {t("pillar3Desc")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
