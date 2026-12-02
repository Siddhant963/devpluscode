import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Event } from "@/models/Event";
import { EventCard } from "@/components/EventCard";

// TODO(admin CMS): these figures come from the brief; move to the WebsiteSettings collection.
const STATS = [["500+", "Students Connected"], ["10+", "Workshops"], ["12+", "Events"], ["5+", "Hackathons"]];

export const dynamic = "force-dynamic";

export default async function Home() {
  let upcoming: Record<string, unknown>[] = [];
  try {
    await connectDB();
    upcoming = JSON.parse(JSON.stringify(
      await Event.find({ status: "published", startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }).limit(3).lean()));
  } catch { /* database not configured yet: render without events */ }

  return (
    <>
      <section className="mx-auto max-w-4xl px-4 pt-24 pb-16 text-center">
        <p className="text-sm font-medium text-accent">Jabalpur, India · Since 2022</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-6xl">
          Where Developers Connect, Innovate &amp; Build the <span className="bg-linear-to-r from-accent to-accent-2 bg-clip-text text-transparent">Future.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Dev+ Code is a technology community connecting students, developers, and innovators through learning,
          collaboration, workshops, hackathons, and emerging technologies.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/events" className="btn-primary">Explore Events</Link>
          <Link href="/signup" className="btn-ghost">Join Our Community</Link>
        </div>
      </section>

      <section aria-label="Community statistics" className="mx-auto grid max-w-4xl grid-cols-2 gap-4 px-4 sm:grid-cols-4">
        {STATS.map(([n, l]) => (
          <div key={l} className="card p-5 text-center">
            <div className="text-3xl font-bold text-accent">{n}</div>
            <div className="mt-1 text-sm text-muted">{l}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-semibold">Upcoming events</h2>
          <Link href="/events" className="text-sm text-accent hover:underline">View all</Link>
        </div>
        {upcoming.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => <EventCard key={String(e._id)} e={e as never} />)}
          </div>
        ) : (
          <p className="card mt-6 p-8 text-center text-muted">No upcoming events announced yet. Follow us on Instagram and LinkedIn for updates.</p>
        )}
      </section>
    </>
  );
}
