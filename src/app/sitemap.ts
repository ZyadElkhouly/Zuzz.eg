import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/services/store.service";
import { getAppBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();
  const staticPaths = ["", "/shop", "/about", "/contact"];
  const locales = ["en", "ar"];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const p of staticPaths) {
      entries.push({
        url: `${baseUrl}/${locale}${p}`,
        lastModified: new Date(),
        changeFrequency: p === "" || p === "/shop" ? "daily" : "monthly",
        priority: p === "" ? 1 : 0.8,
      });
    }
  }

  try {
    const products = await getProducts({
      sort: "newest",
      inStock: false,
      page: 1,
      limit: 48,
    });

    for (const prod of products.items) {
      for (const locale of locales) {
        entries.push({
          url: `${baseUrl}/${locale}/products/${prod.slug}`,
          lastModified: new Date(prod.createdAt),
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
  } catch {
    // Fallback to static entries if DB unavailable during build
  }

  return entries;
}
