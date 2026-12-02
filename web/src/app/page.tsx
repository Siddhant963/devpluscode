import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Event } from "@/models/Event";
import { EventCard } from "@/components/EventCard";
import { HeroBackground } from "@/components/anim/HeroBackground";
import { Reveal } from "@/components/anim/Reveal";
import { Counter } from "@/components/anim/Counter";
import { Magnetic, Tilt } from "@/components/anim/Interactive";
import { HorizontalScroller } from "@/components/anim/HorizontalScroller";
import { Leadership } from "@/components/Leadership";
import { HISTORY, TECH } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";

export const metadata = {
  ...buildMetadata({ title: "Dev+ Code", path: "/", description: "Join Dev+ Code, a technology and developer community from Jabalpur, MP. Explore AI workshops, automation, hackathons, coding events, and opportunities for students and developers." }),
  title: { absolute: "Dev+ Code | Developer Community, Tech Events & Workshops in Jabalpur" },
};

// TODO(admin CMS): these figures come from the brief; move to the WebsiteSettings collection.
const STATS = [["500+", "Students Connected"], ["10+", "Workshops"], ["12+", "Events"], ["5+", "Hackathons"]];
const KEYWORDS = ["LEARN", "BUILD", "AUTOMATE", "INNOVATE", "CONNECT", "GROW"];

export const dynamic = "force-dynamic";

export default async function Home() {
  let upcoming: Record<string, unknown>[] = [];
  try {
    await connectDB();
    upcoming = JSON.parse(JSON.stringify(
      await Event.find({ status: "published", startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }).limit(8).lean()));
  } catch { /* database not configured: render without events */ }

  return (
    <>
      {/* 1. Hero */}
      <section className="relative isolate flex min-h-[calc(100svh-57px)] items-center overflow-hidden">
        <HeroBackground />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center">
          <p className="text-sm font-medium tracking-wide text-accent">Jabalpur, India · Since 2022</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Connect, Learn &amp; Build with Dev+ Code: <span className="gradient-text">Jabalpur&apos;s Technology Community.</span>
          </h1>
          <p className="mt-5 text-xl font-medium sm:text-2xl">Where Developers Connect, Innovate &amp; Build the Future.</p>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            Connecting students, developers, innovators, and technology enthusiasts through AI, automation, development, workshops, and hackathons.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Magnetic><Link href="/events" className="btn-primary">Explore Events</Link></Magnetic>
            <Magnetic><Link href="/signup" className="btn-ghost">Join Our Community</Link></Magnetic>
          </div>
          <ul className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-semibold tracking-[0.3em] text-muted" aria-label="What we do">
            {KEYWORDS.map((k) => <li key={k} className="transition-colors hover:text-accent">{k}</li>)}
          </ul>
        </div>
      </section>

      {/* 2. Stats */}
      <section aria-label="Community statistics" className="mx-auto max-w-5xl px-4">
        <Reveal stagger={0.1} className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STATS.map(([n, l]) => (
            <div key={l} className="card p-6 text-center">
              <div className="gradient-text text-4xl font-bold"><Counter value={n} /></div>
              <div className="mt-1 text-sm text-muted">{l}</div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* 3. About */}
      <section className="mx-auto mt-28 max-w-6xl px-4">
        <Reveal className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">About Dev+ Code</h2>
            <p className="mt-4 text-muted">
              Founded in 2022 at Shri Ram Group of Institutions, Jabalpur, Madhya Pradesh, Dev+ Code is a community where students and
              developers from across India learn, build and grow together through workshops, hackathons and technology events.
            </p>
            <Link href="/about" className="btn-ghost mt-6">Our story</Link>
          </div>
          <div className="grid gap-4">
            <Tilt><div className="card p-5"><h3 className="font-semibold text-accent">Vision</h3><p className="mt-1 text-sm text-muted">A community where students become developers, developers become innovators, and ideas become real-world technology.</p></div></Tilt>
            <Tilt><div className="card p-5"><h3 className="font-semibold text-accent">Mission</h3><p className="mt-1 text-sm text-muted">Learn. Build. Automate. Grow: practical learning, collaboration and hands-on building for every student.</p></div></Tilt>
          </div>
        </Reveal>
      </section>

      {/* 4. What we explore */}
      <section className="mx-auto mt-28 max-w-6xl px-4">
        <h2 className="text-3xl font-bold">What we explore</h2>
        <HorizontalScroller label="Technologies" className="mt-6">
          {TECH.map(([t, d]) => (
            <article key={t} className="card w-64 p-5 transition-colors hover:border-accent">
              <div className="gradient-text text-2xl font-bold">{t.charAt(0)}</div>
              <h3 className="mt-3 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
              <Link href={`/events?q=${encodeURIComponent(t.split(" ")[0])}`} className="mt-4 inline-block text-sm text-accent hover:underline">Related events →</Link>
            </article>
          ))}
        </HorizontalScroller>
      </section>

      {/* 5. Upcoming events */}
      <section className="mx-auto mt-28 max-w-6xl px-4">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-bold">Upcoming events</h2>
          <Link href="/events" className="text-sm text-accent hover:underline">View all</Link>
        </div>
        {upcoming.length ? (
          <HorizontalScroller label="Upcoming events" className="mt-6">
            {upcoming.map((e) => <div key={String(e._id)} className="w-80 *:h-full"><EventCard e={e as never} /></div>)}
          </HorizontalScroller>
        ) : (
          <p className="card mt-6 p-8 text-center text-muted">No upcoming events announced yet. Follow us on Instagram and LinkedIn for updates.</p>
        )}
      </section>

      {/* 8. Journey */}
      <section className="mx-auto mt-28 max-w-6xl px-4">
        <h2 className="text-3xl font-bold">Our journey</h2>
        <HorizontalScroller label="Community timeline" className="mt-6">
          {HISTORY.map((h, i) => (
            <article key={h.title} className="card relative w-72 p-5">
              <div className="text-sm font-semibold text-accent">{h.year ?? `Milestone ${i}`}</div>
              <h3 className="mt-2 font-semibold">{h.title}</h3>
              <p className="mt-2 text-sm text-muted">{h.text}</p>
            </article>
          ))}
        </HorizontalScroller>
      </section>

      {/* 9. Leadership */}
      <section className="mx-auto mt-28 max-w-6xl px-4">
        <h2 className="mb-6 text-3xl font-bold">Leadership team</h2>
        <Leadership />
      </section>

      {/* 10. CTA */}
      <section className="mx-auto mt-28 max-w-4xl px-4">
        <Reveal className="card relative overflow-hidden p-10 text-center sm:p-16">
          <div aria-hidden className="absolute -inset-px -z-10 bg-linear-to-br from-accent/15 via-transparent to-accent-3/15" />
          <h2 className="text-3xl font-bold sm:text-5xl">Your Next Big Idea <span className="gradient-text">Starts Here.</span></h2>
          <div className="mt-8"><Magnetic><Link href="/signup" className="btn-primary">Become Part of Dev+ Code</Link></Magnetic></div>
        </Reveal>
      </section>
    </>
  );
}
