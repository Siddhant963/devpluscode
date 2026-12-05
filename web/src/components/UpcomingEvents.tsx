/**
 * Responsive grid of event cards with a friendly empty state; used by the home page, /events and past listings.
 *
 * Responsibilities: layout (1 column at 360px, 2 at sm, 3 at lg) and the empty message.
 * Deliberately does NOT query the database; callers pass already-filtered items.
 */
import { EventCard, type EventCardData } from "@/components/EventCard";
import { Reveal } from "@/components/anim/Reveal";

/** @param props.items events to show. @param props.emptyMessage text when `items` is empty. */
export function UpcomingEvents({ items, emptyMessage = "No upcoming events announced yet. Follow us on Instagram and LinkedIn for updates." }: {
  items: (EventCardData & { _id?: string })[]; emptyMessage?: string;
}) {
  if (!items.length) return <p className="card mt-6 p-8 text-center text-muted">{emptyMessage}</p>;
  return (
    <Reveal stagger={0.08} className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((e) => <EventCard key={e._id ?? e.slug} e={e} />)}
    </Reveal>
  );
}
