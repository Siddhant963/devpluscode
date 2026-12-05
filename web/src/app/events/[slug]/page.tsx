/**
 * Public event detail page (/events/:slug) with SEO metadata, JSON-LD and the registration entry point.
 * Scope: Only published events are shown; unknown slugs 404.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Event } from "@/models/Event";
import { RegisterModal } from "@/components/RegisterModal";
import { regStatus } from "@/components/EventCard";
import { buildMetadata, eventLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  await connectDB();
  const e = await Event.findOne({ slug, status: "published" }).lean();
  return e ? JSON.parse(JSON.stringify(e)) : null;
}

/** Per-event metadata; 404 metadata when the event is not published. @param params route params (slug). */
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const e = await load(slug).catch(() => null);
  if (!e) return { title: "Event not found" };
  return buildMetadata({ title: e.title, description: String(e.description).slice(0, 160), path: `/events/${e.slug}`, image: e.coverImage, type: "article" });
}

/** Public event detail page with registration modal; calls notFound() for unknown/unpublished slugs. */
export default async function EventPage({ params }: P) {
  const { slug } = await params;
  const e = await load(slug).catch(() => null);
  if (!e) notFound();
  const past = new Date(e.startsAt) < new Date();
  const status = past ? "Closed" : regStatus(e);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Breadcrumbs items={[{ name: "Events", path: "/events" }, { name: e.title, path: `/events/${e.slug}` }]} />
      <JsonLd data={eventLd(e)} />
      <span className="rounded-full border border-accent/40 px-2.5 py-0.5 text-xs capitalize text-accent">{e.category}</span>{past && <span className="ml-2 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">Past event</span>}
      <h1 className="mt-3 text-3xl font-bold">{e.title}</h1>
      <p className="mt-2 text-muted">
        {new Date(e.startsAt).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })} · <span className="capitalize">{e.mode}</span>{e.venue ? ` · ${e.venue}` : ""}
      </p>
      <p className="mt-6 whitespace-pre-line leading-relaxed">{e.description}</p>

      {e.agenda?.length > 0 && (
        <section className="mt-10"><h2 className="text-xl font-semibold">Agenda</h2>
          <ul className="mt-3 space-y-2">{e.agenda.map((a: { time: string; title: string }, i: number) => (
            <li key={i} className="card px-4 py-3 text-sm"><span className="text-accent">{a.time}</span> · {a.title}</li>))}</ul>
        </section>
      )}
      {e.eligibility && <section className="mt-10"><h2 className="text-xl font-semibold">Eligibility</h2><p className="mt-2 whitespace-pre-line text-muted">{e.eligibility}</p></section>}
      {e.rules && <section className="mt-10"><h2 className="text-xl font-semibold">Rules</h2><p className="mt-2 whitespace-pre-line text-muted">{e.rules}</p></section>}
      {e.faqs?.length > 0 && (
        <section className="mt-10"><h2 className="text-xl font-semibold">FAQs</h2>
          {e.faqs.map((f: { q: string; a: string }, i: number) => (
            <details key={i} className="card mt-2 px-4 py-3"><summary className="cursor-pointer font-medium">{f.q}</summary><p className="mt-2 text-sm text-muted">{f.a}</p></details>))}
        </section>
      )}

      <section className="card mt-10 p-6">
        <h2 className="text-xl font-semibold">Registration</h2>
        <p className="mt-1 text-sm text-muted">Status: {status}{e.registrationDeadline && ` · Deadline ${new Date(e.registrationDeadline).toLocaleDateString("en-IN", { dateStyle: "medium" })}`}</p>
        {past ? <p className="mt-4 text-sm">This event has already taken place.</p>
          : status === "Closed" ? <p className="mt-4 text-sm">Registration is closed for this event.</p>
          : <div className="mt-4"><RegisterModal slug={e.slug} title={e.title} /></div>}
      </section>
    </article>
  );
}
