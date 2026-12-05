/**
 * Event use cases: admin create / update / list / get / delete and the public upcoming + completed queries.
 *
 * Responsibilities: poster ownership checks, slug generation, mapping `published` to `status`, delete ordering
 * (registrations, event, then best-effort image delete) and the public visibility rules.
 * Deliberately does NOT parse HTTP, check permissions (routes do) or talk to Cloudinary (the injected `ImageStore`).
 */
import mongoose from "mongoose";
import { HttpError } from "@/lib/errors";
import { eventInput, type EventInput } from "@/lib/schemas";
import { isOwnedPosterUrl } from "@/lib/cloudinary";
import { utcToIstInput } from "@/lib/ist";
import type { ImageStore } from "./ports";
import { Event } from "@/models/Event";
import { Registration } from "@/models/Registration";

/** Rows per admin list page. */
export const ADMIN_PAGE_SIZE = 20;
/** Hard cap on the public upcoming list (architecture section 5). */
export const UPCOMING_LIMIT = 50;

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Public id embedded in a Cloudinary URL: the part after `/upload/` minus version prefix and file extension. */
function publicIdFromUrl(url: string): string {
  const rest = new URL(url).pathname.split("/image/upload/")[1] ?? "";
  return rest.replace(/^v\d+\//, "").replace(/\.[A-Za-z0-9]+$/, "");
}

/**
 * Rejects posters that are not ours. A URL must be on our cloud + folder AND its id must equal `posterPublicId`,
 * otherwise a client could pair a valid URL with someone else's public id and make us delete that image later.
 * @throws HttpError 400 on mismatch, or when only one of url/publicId is given.
 */
function assertPoster(data: Pick<EventInput, "posterUrl" | "posterPublicId">): void {
  const { posterUrl, posterPublicId } = data;
  if (!posterUrl && !posterPublicId) return;
  if (!posterUrl || !posterPublicId) throw new HttpError(400, "posterUrl and posterPublicId must be sent together");
  if (!isOwnedPosterUrl(posterUrl)) throw new HttpError(400, "Poster must be uploaded to our image hosting");
  if (publicIdFromUrl(posterUrl) !== posterPublicId) throw new HttpError(400, "Poster public id does not match the URL");
}

/** Maps validated input to stored fields; `published` drives `status` (the field public queries use). */
function toDoc(data: EventInput) {
  return { ...data, status: data.published ? "published" : "draft", coverImage: data.posterUrl };
}

function assertObjectId(id: string): void {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Event not found");
}

/** Best-effort image delete: a failure is logged (id only) and never propagated. */
async function destroyQuietly(store: ImageStore, publicId: string): Promise<void> {
  try {
    await store.destroy(publicId);
  } catch (e) {
    console.error("poster delete failed", { publicId, err: e instanceof Error ? e.message : "unknown error" });
  }
}

/**
 * Creates an event from raw admin input.
 * @param raw untrusted body (validated here with `eventInput`).
 * @returns the saved event document. New items default to published.
 * @throws ZodError invalid input; HttpError 400 for a foreign poster.
 */
export async function createEvent(raw: unknown) {
  const data = eventInput.parse(raw);
  assertPoster(data);
  const base = slugify(data.title) || "event";
  let slug = base, n = 1;
  while (await Event.exists({ slug })) slug = `${base}-${++n}`;
  return Event.create({ ...toDoc(data), slug });
}

/**
 * Applies a partial update. The patch is merged over the stored values and the whole result re-validated, so the
 * same rules (venue, poster-to-publish, IST date) hold on every write. The slug never changes (URLs stay stable).
 * @param id event id. @param patch partial raw input. @param store used to delete a replaced poster.
 * @throws HttpError 404 unknown id; 400 foreign poster; ZodError invalid merged input.
 * Side effects: when the poster changed, the old image is deleted best effort, and only if no other event uses it.
 */
export async function updateEvent(id: string, patch: Record<string, unknown>, store: ImageStore) {
  assertObjectId(id);
  const ev = await Event.findById(id);
  if (!ev) throw new HttpError(404, "Event not found");
  const current = {
    title: ev.title, description: ev.description, type: ev.type, startsAtIst: utcToIstInput(ev.startsAt),
    mode: ev.mode, venue: ev.venue ?? undefined, posterUrl: ev.posterUrl ?? undefined,
    posterPublicId: ev.posterPublicId ?? undefined, published: ev.status === "published",
    capacity: ev.capacity ?? undefined,
  };
  const data = eventInput.parse({ ...current, ...patch });
  assertPoster(data);
  const oldPublicId: string | undefined = ev.posterPublicId ?? undefined;
  ev.set({ ...toDoc(data), posterUrl: data.posterUrl, posterPublicId: data.posterPublicId });
  await ev.save();
  if (oldPublicId && oldPublicId !== data.posterPublicId && !(await Event.exists({ posterPublicId: oldPublicId }))) {
    await destroyQuietly(store, oldPublicId);
  }
  return ev;
}

/**
 * Lists every event regardless of status, newest start first, with each one's registration count.
 * @param page 1-based page number (invalid values become 1).
 */
export async function listAdmin(page = 1) {
  const current = Math.max(1, Math.floor(page) || 1);
  const [events, total] = await Promise.all([
    Event.find().sort({ startsAt: -1, _id: -1 }).skip((current - 1) * ADMIN_PAGE_SIZE).limit(ADMIN_PAGE_SIZE).lean(),
    Event.countDocuments(),
  ]);
  const counts = await Registration.aggregate([
    { $match: { event: { $in: events.map((e) => e._id) } } },
    { $group: { _id: "$event", n: { $sum: 1 } } },
  ]);
  const byEvent = new Map(counts.map((c) => [String(c._id), c.n as number]));
  const items = events.map((e) => ({ ...e, registrationCount: byEvent.get(String(e._id)) ?? 0 }));
  return { items, total, page: current, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

/** Loads one event (any status) with its registration count so the UI can confirm a delete. @throws HttpError 404. */
export async function getEvent(id: string) {
  assertObjectId(id);
  const ev = await Event.findById(id).lean();
  if (!ev) throw new HttpError(404, "Event not found");
  return { ...ev, registrationCount: await Registration.countDocuments({ event: ev._id }) };
}

/**
 * Deletes registrations first, then the event, so a crash in between never leaves orphan registrations pointing at
 * a missing event. The poster is removed last and best effort: a storage failure must not undo the delete.
 * @returns `{ deletedRegistrations }`. @throws HttpError 404 unknown id.
 */
export async function deleteEvent(id: string, store: ImageStore) {
  assertObjectId(id);
  const ev = await Event.findById(id).lean();
  if (!ev) throw new HttpError(404, "Event not found");
  const { deletedCount } = await Registration.deleteMany({ event: ev._id });
  await Event.deleteOne({ _id: ev._id });
  if (ev.posterPublicId) await destroyQuietly(store, ev.posterPublicId);
  return { deletedRegistrations: deletedCount };
}

/** Published events starting now or later, soonest first, at most `UPCOMING_LIMIT`. Uses the {status,startsAt} index. */
export async function listUpcoming(now: Date = new Date()) {
  return Event.find({ status: "published", startsAt: { $gte: now } }).sort({ startsAt: 1 }).limit(UPCOMING_LIMIT).lean();
}

/** Published events that already started, most recent first, paginated (`limit` per page). */
export async function listCompleted(page = 1, limit = 12, now: Date = new Date()) {
  const current = Math.max(1, Math.floor(page) || 1);
  const filter = { status: "published", startsAt: { $lt: now } };
  const [items, total] = await Promise.all([
    Event.find(filter).sort({ startsAt: -1 }).skip((current - 1) * limit).limit(limit).lean(),
    Event.countDocuments(filter),
  ]);
  return { items, total, page: current, pages: Math.max(1, Math.ceil(total / limit)) };
}

/**
 * Mongo filter for the public /events page. `when` is "completed" for past events; anything else (including a
 * missing or unknown value) means upcoming, so past items can never leak into the default listing.
 * @param extra optional category/mode/title filters already sanitised by the caller.
 */
export function publicEventFilter(when: string | undefined, extra: Record<string, unknown> = {}, now: Date = new Date()) {
  return { ...extra, status: "published", startsAt: when === "completed" ? { $lt: now } : { $gte: now } };
}
