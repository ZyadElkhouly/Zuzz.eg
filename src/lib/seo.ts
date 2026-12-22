import type { Metadata } from "next";

export function getAppBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function buildPageMetadata(params: {
  locale: string;
  path: string;
  title: string;
  description: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const baseUrl = getAppBaseUrl();
  const cleanPath = params.path.startsWith("/") ? params.path : `/${params.path}`;
  const canonicalPath = cleanPath === "/" ? "" : cleanPath;

  return {
    title: params.title,
    description: params.description,
    alternates: {
      canonical: `${baseUrl}/${params.locale}${canonicalPath}`,
      languages: {
        en: `${baseUrl}/en${canonicalPath}`,
        ar: `${baseUrl}/ar${canonicalPath}`,
      },
    },
    openGraph: {
      title: params.title,
      description: params.description,
      url: `${baseUrl}/${params.locale}${canonicalPath}`,
      locale: params.locale === "ar" ? "ar_SA" : "en_US",
      type: "website",
      ...(params.image ? { images: [{ url: params.image }] } : {}),
    },
    twitter: {
      card: params.image ? "summary_large_image" : "summary",
      title: params.title,
      description: params.description,
      ...(params.image ? { images: [params.image] } : {}),
    },
    ...(params.noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}
