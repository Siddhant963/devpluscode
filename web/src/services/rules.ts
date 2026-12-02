import crypto from "node:crypto";
import { HttpError } from "@/lib/errors";

export type EventLike = {
  status: string; startsAt: Date; endsAt?: Date | null;
  registrationDeadline?: Date | null; capacity?: number | null; waitlistEnabled?: boolean;
  customFields?: { key: string; label: string; required?: boolean }[];
};

/** Throws if registration is closed. */
export function assertOpen(ev: EventLike, now = new Date()) {
  if (ev.status !== "published") throw new HttpError(404, "Event not found");
  const close = ev.registrationDeadline ?? ev.endsAt ?? ev.startsAt;
  if (now > close) throw new HttpError(409, "Registration is closed for this event");
}

export const newRegId = () => "DPC-" + crypto.randomBytes(5).toString("hex").toUpperCase();

export function checkAnswers(ev: EventLike, answers: Record<string, string>) {
  for (const f of ev.customFields ?? []) {
    if (f.required && !answers[f.key]?.trim()) throw new HttpError(400, `"${f.label}" is required`);
  }
}
