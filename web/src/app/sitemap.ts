/**
 * Dynamic sitemap.xml listing static pages and published events.
 * Scope: Read-only; queries the database at request time.
 */
import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Event } from "@/models/Event";
import { abs } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** sitemap.xml: static pages plus published events. Falls back to static pages only if the DB is unreachable. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["/", "/about", "/events", "/contact"].map((p) => ({ url: abs(p), changeFrequency: p === "/events" ? "daily" : "monthly", priority: p === "/" ? 1 : 0.7 }));
  try {
    await connectDB();
    // Published events only (past events stay indexed as historical content).
    const events = await Event.find({ status: "published" }).select("slug updatedAt").lean();
    return [...pages, ...events.map((e: { slug: string; updatedAt?: Date }) => ({ url: abs(`/events/${e.slug}`), lastModified: e.updatedAt, priority: 0.8 }))];
  } catch {
    return pages; // DB unavailable: still serve the static routes
  }
}
