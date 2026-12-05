/**
 * Dynamic robots.txt; blocks all crawlers unless indexing is allowed for the current APP_URL.
 * Scope: does not decide indexing rules itself (see lib/seo).
 */
import type { MetadataRoute } from "next";
import { abs, indexingAllowed } from "@/lib/seo";

export const dynamic = "force-dynamic"; // read env at request time, not build time

/** robots.txt: blocks everything when indexing is off (see indexingAllowed); otherwise allows crawling except /admin, /api, auth and dashboard pages. */
export default function robots(): MetadataRoute.Robots {
  // Dev/staging (or SEO_INDEXING=false) blocks everything.
  if (!indexingAllowed()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/login", "/signup", "/dashboard"] }],
    sitemap: abs("/sitemap.xml"),
  };
}
