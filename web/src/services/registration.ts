/**
 * Registration use cases: public email-keyed sign-up, confirmation mail, admin listing and check-in.
 *
 * Responsibilities: capacity / waitlist / deadline rules, duplicate protection, recording `emailStatus`.
 * Deliberately does NOT parse HTTP, validate raw input (lib/schemas.ts) or talk to SMTP (the `Mailer` port).
 */
import { HttpError } from "@/lib/errors";
import { smtpEnv } from "@/lib/env";
import { assertOpen, newRegId } from "./rules";
import { buildConfirmationEmail } from "./confirmationEmail";
import type { Mailer } from "./ports";
import type { RegistrationInput } from "@/lib/schemas";
import { Event } from "@/models/Event";
import { Registration } from "@/models/Registration";

/** Rows per admin page (architecture section 5). */
export const REGISTRATIONS_PAGE_SIZE = 50;

const ALREADY_REGISTERED = "You are already registered for this event";

/**
 * Error message that is safe to log: the configured SMTP password is masked because some SMTP
 * libraries echo credentials inside connection errors.
 */
function safeErrorMessage(e: unknown): string {
  if (!(e instanceof Error)) return "unknown error";
  const { pass } = smtpEnv();
  return pass ? e.message.split(pass).join("***") : e.message;
}

/**
 * Registers one person for a published, open event. No account is needed; the email (lowercased by the schema)
 * is the identity, enforced by the unique {event,email} index.
 * @param slug event slug.
 * @param input validated registration data.
 * @returns the saved registration (status confirmed or waitlisted, no emailStatus yet) and its event.
 * @throws HttpError 404 missing/unpublished event, 409 closed (deadline or past), full without waitlist, or duplicate email.
 * Side effects: increments `confirmedCount` when a seat is taken; rolled back if the insert fails.
 */
async function createRegistration(slug: string, input: RegistrationInput) {
  const ev = await Event.findOne({ slug });
  if (!ev) throw new HttpError(404, "Event not found");
  assertOpen(ev);

  // Atomically claim a seat; the conditional update prevents overbooking under concurrency.
  let status: "confirmed" | "waitlisted" = "confirmed";
  if (ev.capacity) {
    const claimed = await Event.findOneAndUpdate(
      { _id: ev._id, $expr: { $lt: ["$confirmedCount", "$capacity"] } },
      { $inc: { confirmedCount: 1 } },
    );
    if (!claimed) {
      if (!ev.waitlistEnabled) throw new HttpError(409, "This event is full");
      status = "waitlisted";
    }
  } else {
    await Event.updateOne({ _id: ev._id }, { $inc: { confirmedCount: 1 } });
  }

  try {
    const { website: _honeypot, ...fields } = input; // eslint-disable-line @typescript-eslint/no-unused-vars
    const reg = await Registration.create({ ...fields, event: ev._id, regId: newRegId(), status });
    return { ev, reg };
  } catch (e) {
    // Waitlisted rows never took a seat, so only a confirmed claim needs to be given back.
    if (status === "confirmed") await Event.updateOne({ _id: ev._id }, { $inc: { confirmedCount: -1 } });
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, ALREADY_REGISTERED);
    throw e;
  }
}

/**
 * Registers a person without sending mail. See `createRegistration` for rules and errors.
 * @returns the saved registration document.
 */
export async function registerForEvent(slug: string, input: RegistrationInput) {
  return (await createRegistration(slug, input)).reg;
}

/**
 * Registers, then sends the confirmation and records `emailStatus` (sent / failed / skipped).
 * A mail failure never fails the registration: the row is already saved, so the user must still get success.
 * @param input event slug and the validated registration data.
 * @param deps injected ports.
 * @returns the registration and the final emailStatus.
 * @throws HttpError exactly as `registerForEvent`.
 * Logging: only the reg id and the error message (never body, phone or SMTP credentials).
 */
export async function registerAndNotify(
  input: { slug: string; registration: RegistrationInput },
  deps: { mailer: Mailer },
) {
  const { ev, reg } = await createRegistration(input.slug, input.registration);
  let emailStatus: "sent" | "failed" | "skipped";
  try {
    const mail = buildConfirmationEmail(ev, reg);
    emailStatus = await deps.mailer.send({ to: reg.email, ...mail });
  } catch (e) {
    console.error("registration email failed", { regId: reg.regId, error: safeErrorMessage(e) });
    emailStatus = "failed";
  }
  await Registration.updateOne({ _id: reg._id }, { emailStatus });
  reg.emailStatus = emailStatus;
  return { reg, emailStatus };
}

/**
 * Lists an event's registrations, newest first.
 * @param eventId event _id.
 * @param page 1-based page number (values below 1 are treated as 1).
 * @returns items (plain objects), total, page and pages.
 */
export async function listRegistrations(eventId: string, page = 1) {
  const current = Math.max(1, Math.floor(page) || 1);
  const filter = { event: eventId };
  const [items, total] = await Promise.all([
    Registration.find(filter).sort({ createdAt: -1, _id: -1 })
      .skip((current - 1) * REGISTRATIONS_PAGE_SIZE).limit(REGISTRATIONS_PAGE_SIZE).lean(),
    Registration.countDocuments(filter),
  ]);
  return { items, total, page: current, pages: Math.max(1, Math.ceil(total / REGISTRATIONS_PAGE_SIZE)) };
}

/**
 * Lists registrations across all events, newest first, each with its event's title.
 * @param page 1-based page number (values below 1 are treated as 1).
 * @returns items (plain objects with eventTitle), total, page and pages.
 */
export async function listAllRegistrations(page = 1) {
  const current = Math.max(1, Math.floor(page) || 1);
  const [rows, total] = await Promise.all([
    Registration.find().sort({ createdAt: -1, _id: -1 })
      .skip((current - 1) * REGISTRATIONS_PAGE_SIZE).limit(REGISTRATIONS_PAGE_SIZE)
      .populate({ path: "event", model: Event, select: "title" }).lean(),
    Registration.countDocuments(),
  ]);
  const items = rows.map((r) => ({ ...r, eventTitle: (r.event as { title?: string } | null)?.title ?? "(deleted event)" }));
  return { items, total, page: current, pages: Math.max(1, Math.ceil(total / REGISTRATIONS_PAGE_SIZE)) };
}

/** Marks a confirmed registration as attended. @throws HttpError 404 unknown regId for the event, 409 already checked in or not confirmed. */
export async function checkIn(eventId: string, regId: string) {
  const reg = await Registration.findOne({ regId, event: eventId });
  if (!reg) throw new HttpError(404, "Registration not found for this event");
  if (reg.status === "attended") throw new HttpError(409, "Already checked in");
  if (reg.status !== "confirmed") throw new HttpError(409, `Cannot check in a ${reg.status} registration`);
  reg.status = "attended"; reg.attendedAt = new Date(); await reg.save();
  return reg;
}
