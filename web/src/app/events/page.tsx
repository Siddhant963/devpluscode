/**
 * Public /events listing with filters and pagination.
 * Scope: Filtered URLs are noindex and canonical to /events.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Event, EVENT_CATEGORIES } from "@/models/Event";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { publicEventFilter } from "@/services/events";
import { buildMetadata } from "@/lib/seo";
import { Reveal } from "@/components/anim/Reveal";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";

type SP = { q?: string; category?: string; mode?: string; when?: string };
// Filtered/search URLs are noindex and canonicalise to /events so they never compete as duplicates.
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const filtered = Object.keys(await searchParams).length > 0;
  return buildMetadata({ title: "Tech Events, Workshops & Hackathons in Jabalpur", path: "/events", noindex: filtered,
    description: "Browse upcoming and past Dev+ Code events: AI workshops, automation, coding events and hackathons for students and developers." });
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Public events list with pagination; @param searchParams resolved query (page). */
export default async function EventsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const extra: Record<string, unknown> = {};
  if (sp.category && (EVENT_CATEGORIES as readonly string[]).includes(sp.category)) extra.category = sp.category;
  if (sp.mode && ["online", "offline", "hybrid"].includes(sp.mode)) extra.mode = sp.mode;
  if (sp.q) extra.title = { $regex: esc(sp.q.slice(0, 100)), $options: "i" };
  const filter = publicEventFilter(sp.when, extra);

  let items: never[] = [], failed = false;
  try {
    await connectDB();
    items = JSON.parse(JSON.stringify(await Event.find(filter).sort({ startsAt: sp.when === "completed" ? -1 : 1 }).limit(60).lean()));
  } catch { failed = true; }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ name: "Events", path: "/events" }]} />
      <Reveal><h1 className="text-3xl font-bold">Events</h1></Reveal>
      <form className="mt-6 flex flex-wrap gap-3" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Search by title" aria-label="Search events" className="input max-w-xs" />
        <select name="category" defaultValue={sp.category ?? ""} aria-label="Category" className="input w-auto capitalize">
          <option value="">All categories</option>
          {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="mode" defaultValue={sp.mode ?? ""} aria-label="Format" className="input w-auto">
          <option value="">Online &amp; offline</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
        </select>
        <select name="when" defaultValue={sp.when ?? "upcoming"} aria-label="Time" className="input w-auto">
          <option value="upcoming">Upcoming</option><option value="completed">Completed</option>
        </select>
        <button className="btn-primary">Filter</button>
        <Link href="/events" className="btn-ghost">Reset</Link>
      </form>

      {failed ? (
        <p className="card mt-8 p-8 text-center text-muted" role="alert">Events are temporarily unavailable. Please try again soon.</p>
      ) : (
        <UpcomingEvents items={items} emptyMessage={sp.when === "completed" ? "No past events to show yet." : "No upcoming events match your filters. Check back soon!"} />
      )}
    </div>
  );
}
