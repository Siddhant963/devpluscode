import type { MetadataRoute } from "next";
import { abs, indexingAllowed } from "@/lib/seo";

export const dynamic = "force-dynamic"; // read env at request time, not build time

export default function robots(): MetadataRoute.Robots {
  // Dev/staging (or SEO_INDEXING != "true") blocks everything.
  if (!indexingAllowed()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/login", "/signup", "/dashboard"] }],
    sitemap: abs("/sitemap.xml"),
  };
}
