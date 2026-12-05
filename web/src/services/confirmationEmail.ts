/**
 * Builds the registration confirmation email (pure: no I/O, no env, no clock).
 *
 * Responsibilities: subject, plain text and simple HTML containing the event title, IST date/time, venue/mode,
 * the registration status line (incl. Waitlisted) and every detail the registrant submitted.
 * Security: all user-supplied text is HTML-escaped in the HTML part, and CR/LF are removed from the subject
 * to prevent header injection. Does NOT send mail (see `Mailer`).
 */
import { formatIst } from "@/lib/ist";

/** The event fields used in the email. */
export interface EventLike {
  title: string;
  startsAt: Date;
  mode: string;
  venue?: string;
}

/** The registration fields used in the email. */
export interface RegistrationLike {
  regId: string;
  status: string;
  name: string;
  email: string;
  college?: string;
  phone?: string;
  linkedin?: string;
  qualification?: string;
  tattooStyle?: string;
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escapes text for HTML element content. */
function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Human status line shown near the top of the email. */
function statusLine(status: string): string {
  if (status === "waitlisted") return "Status: Waitlisted - the event is full; we will email you if a place opens up.";
  if (status === "pending") return "Status: Pending";
  return "Status: Confirmed";
}

/**
 * Builds the confirmation email for one registration.
 * @param ev the event registered for.
 * @param reg the saved registration.
 * @returns subject (single line), text and html bodies.
 * @throws RangeError if `ev.startsAt` is an invalid Date.
 */
export function buildConfirmationEmail(ev: EventLike, reg: RegistrationLike): { subject: string; text: string; html: string } {
  const when = `${formatIst(ev.startsAt)} IST`;
  const where = ev.venue ? `${ev.mode} - ${ev.venue}` : ev.mode;
  const status = statusLine(reg.status);
  const details: [string, string | undefined][] = [
    ["Registration ID", reg.regId],
    ["Name", reg.name],
    ["Email", reg.email],
    ["College", reg.college],
    ["Phone", reg.phone],
    ["LinkedIn", reg.linkedin],
    ["Qualification", reg.qualification],
    ["Tattoo style", reg.tattooStyle],
  ];
  // Legacy registrations may lack some fields; skip those instead of printing "undefined".
  const shown = details.filter((d): d is [string, string] => Boolean(d[1]));

  // A newline in the title would let admin-entered text add mail headers.
  const outcome = reg.status === "waitlisted" ? "waitlisted" : "confirmed";
  const subject = `Registration ${outcome}: ${ev.title}`.replace(/[\r\n]+/g, " ").trim();

  const text = [
    `Hi ${reg.name},`,
    "",
    status,
    "",
    `Event: ${ev.title}`,
    `When: ${when}`,
    `Where: ${where}`,
    "",
    "Your details:",
    ...shown.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  const html = [
    `<p>Hi ${esc(reg.name)},</p>`,
    `<p><strong>${esc(status)}</strong></p>`,
    `<p>Event: <strong>${esc(ev.title)}</strong><br>When: ${esc(when)}<br>Where: ${esc(where)}</p>`,
    "<p>Your details:</p>",
    `<ul>${shown.map(([k, v]) => `<li>${esc(k)}: ${esc(v)}</li>`).join("")}</ul>`,
  ].join("\n");

  return { subject, text, html };
}
