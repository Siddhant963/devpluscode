/**
 * Public event card: poster, title, type, IST date/time, description excerpt and a Register button.
 *
 * Responsibilities: presentation of one event. Poster is a next/image with Cloudinary f_auto,q_auto and explicit
 * `sizes` so phones do not download desktop images. Past events show a "Past event" label and no Register button.
 * Deliberately does NOT fetch data or handle registration itself (see RegisterModal).
 */
import Image from "next/image";
import Link from "next/link";
import { RegisterModal } from "@/components/RegisterModal";
import { formatIst } from "@/lib/ist";
import { excerpt, isPastEvent, optimisePosterUrl } from "@/lib/publicEvents";

export type EventCardData = {
  slug: string; title: string; type?: string; category: string; description?: string; startsAt: string; mode: string;
  venue?: string; capacity?: number; confirmedCount: number; registrationDeadline?: string;
  posterUrl?: string; coverImage?: string;
};

/** "Closed" once the deadline (or start) has passed, "Full (waitlist)" at capacity, else "Open". */
export function regStatus(e: EventCardData) {
  const close = new Date(e.registrationDeadline ?? e.startsAt);
  if (close < new Date()) return "Closed";
  if (e.capacity && e.confirmedCount >= e.capacity) return "Full (waitlist)";
  return "Open";
}

/** @param props.e serialisable event data (dates as ISO strings). */
export function EventCard({ e }: { e: EventCardData }) {
  const poster = e.posterUrl ?? e.coverImage;
  const past = isPastEvent(e.startsAt);
  const open = !past && regStatus(e) !== "Closed";
  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      {poster && (
        <div className="relative aspect-[4/5] w-full bg-surface-solid">
          <Image
            src={optimisePosterUrl(poster)} alt={e.title} fill
            sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-accent/40 px-2.5 py-0.5 text-xs capitalize text-accent">{e.type ?? e.category}</span>
          {past && <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">Past event</span>}
        </div>
        <h3 className="mt-3 text-lg font-semibold">{e.title}</h3>
        <p className="mt-2 text-sm text-muted">
          {formatIst(new Date(e.startsAt))} IST{" · "}<span className="capitalize">{e.mode}</span>{e.venue ? ` · ${e.venue}` : ""}
        </p>
        {e.description && <p className="mt-2 text-sm">{excerpt(e.description)}</p>}
        <div className="mt-auto flex flex-wrap gap-3 pt-5">
          {open && <RegisterModal slug={e.slug} title={e.title} />}
          <Link href={`/events/${e.slug}`} className="btn-ghost">View Details</Link>
        </div>
      </div>
    </article>
  );
}
