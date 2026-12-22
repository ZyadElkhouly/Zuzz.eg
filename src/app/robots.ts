import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/en", "/ar", "/en/shop", "/ar/shop", "/en/products/", "/ar/products/"],
        disallow: [
          "/api/",
          "/en/admin",
          "/ar/admin",
          "/en/checkout",
          "/ar/checkout",
          "/en/cart",
          "/ar/cart",
          "/en/orders/",
          "/ar/orders/",
          "/en/invoices/",
          "/ar/invoices/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
