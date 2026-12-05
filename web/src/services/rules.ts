/**
 * Pure registration rules: open/closed checks, custom-field validation, registration id generation.
 * Scope: No database or HTTP access; throws HttpError on violation.
 */
import crypto from "node:crypto";
import { HttpError } from "@/lib/errors";

export type EventLike = {
  status: string; startsAt: Date; endsAt?: Date | null;
  registrationDeadline?: Date | null; capacity?: number | null; waitlistEnabled?: boolean;
  customFields?: { key: string; label: string; required?: boolean }[];
};

/**
 * Throws if registration is closed. Closing time is the deadline, else the end, else the start of the event.
 * @param ev the event; @param now injectable clock for tests.
 * @throws HttpError 404 when the event is not published (hidden as "not found"), 409 when past the closing time.
 */
export function assertOpen(ev: EventLike, now = new Date()) {
  if (ev.status !== "published") throw new HttpError(404, "Event not found");
  const close = ev.registrationDeadline ?? ev.endsAt ?? ev.startsAt;
  if (now > close) throw new HttpError(409, "Registration is closed for this event");
}

/** Returns a random registration id like `DPC-1A2B3C4D5E` (40 random bits; uniqueness is enforced by a DB index). */
export const newRegId = () => "DPC-" + crypto.randomBytes(5).toString("hex").toUpperCase();

/**
 * Ensures every required custom field of the event has a non-blank answer.
 * @throws HttpError 400 naming the first missing field. No side effects.
 */
export function checkAnswers(ev: EventLike, answers: Record<string, string>) {
  for (const f of ev.customFields ?? []) {
    if (f.required && !answers[f.key]?.trim()) throw new HttpError(400, `"${f.label}" is required`);
  }
}
