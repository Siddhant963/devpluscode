import Link from "next/link";

export type EventCardData = {
  slug: string; title: string; category: string; startsAt: string; mode: string;
  venue?: string; capacity?: number; confirmedCount: number; registrationDeadline?: string;
};

export function regStatus(e: EventCardData) {
  const close = new Date(e.registrationDeadline ?? e.startsAt);
  if (close < new Date()) return "Closed";
  if (e.capacity && e.confirmedCount >= e.capacity) return "Full (waitlist)";
  return "Open";
}

export function EventCard({ e }: { e: EventCardData }) {
  const left = e.capacity ? Math.max(0, e.capacity - e.confirmedCount) : null;
  return (
    <article className="card flex flex-col p-5">
      <span className="w-fit rounded-full border border-accent/40 px-2.5 py-0.5 text-xs capitalize text-accent">{e.category}</span>
      <h3 className="mt-3 text-lg font-semibold">{e.title}</h3>
      <p className="mt-2 text-sm text-muted">
        {new Date(e.startsAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
        {" · "}<span className="capitalize">{e.mode}</span>{e.venue ? ` · ${e.venue}` : ""}
      </p>
      <p className="mt-2 text-sm">
        Registration: <strong>{regStatus(e)}</strong>{left !== null && <span className="text-muted"> · {left} seats left</span>}
      </p>
      <Link href={`/events/${e.slug}`} className="btn-ghost mt-5">View Details</Link>
    </article>
  );
}
