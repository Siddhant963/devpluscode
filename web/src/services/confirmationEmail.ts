/**
 * Builds the registration confirmation email (pure: no I/O, no env, no clock).
 * Layout rules: tables and inline styles only (email clients); motion comes from public/email/header.gif.
 * Images load from the live site, so they appear once it has been deployed with that file.
 *
 * Responsibilities: subject, plain text and simple HTML containing the event title, IST date/time, venue/mode,
 * the registration status line (incl. Waitlisted) and every detail the registrant submitted.
 * Security: all user-supplied text is HTML-escaped in the HTML part, and CR/LF are removed from the subject
 * to prevent header injection. Does NOT send mail (see `Mailer`).
 */
import { formatIst } from "@/lib/ist";
import { SITE } from "@/lib/site";

/** The event fields used in the email. */
export interface EventLike {
  title: string;
  startsAt: Date;
  mode: string;
  venue?: string;
  /** Used for the "View event" button; the button points to /events when absent. */
  slug?: string;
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

const SITE_URL = "https://www.devpluscode.com";
const SANS = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";

interface View {
  name: string; title: string; when: string; where: string; status: string; regId: string;
  eventUrl: string; waitlisted: boolean; details: [string, string][];
}

/** The HTML part. Every dynamic string goes through `esc`. */
function renderHtml(v: View): string {
  const accent = v.waitlisted ? "#fbbf24" : "#2dd4bf";
  const badge = v.waitlisted ? "// WAITLISTED" : "// REGISTRATION CONFIRMED";
  const line = (key: string, value: string) =>
    `<tr><td style="padding:6px 0;font:13px/20px ${MONO};color:#8b5cf6;width:70px;vertical-align:top">${key}</td><td style="padding:6px 0;font:14px/20px ${MONO};color:#f1f5f9">${esc(value)}</td></tr>`;
  const dot = (c: string) => `<span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${c};margin-right:6px"></span>`;
  const rows = v.details.map(([k, val]) =>
    `<tr><td style="padding:10px 14px;border-top:1px solid #1e293b;font:13px/20px ${SANS};color:#9aa8bd;width:120px;vertical-align:top">${esc(k)}</td><td style="padding:10px 14px;border-top:1px solid #1e293b;font:14px/20px ${SANS};color:#f1f5f9;word-break:break-word">${esc(val)}</td></tr>`).join("");
  const social = (href: string, label: string) => `<a href="${href}" style="color:#22d3ee;text-decoration:none;margin:0 8px">${label}</a>`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:0;background:#070b14">
<div style="display:none;max-height:0;overflow:hidden">${esc(v.status)} - ${esc(v.title)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#070b14" style="background:#070b14"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" bgcolor="#0b1220" style="width:100%;max-width:600px;background:#0b1220;border:1px solid #1e293b;border-radius:16px;overflow:hidden">

<tr><td style="padding:18px 24px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="background:#ffffff;border-radius:10px;padding:4px"><img src="${SITE_URL}/brand/logo.jpg" width="44" height="44" alt="Dev+ Code logo" style="display:block;border:0;border-radius:8px"></td>
    <td style="padding-left:12px;font:700 20px/24px ${SANS};color:#f1f5f9">Dev<span style="color:#2dd4bf">+</span> Code<br><span style="font:400 12px/16px ${MONO};color:#9aa8bd">developer community</span></td>
  </tr></table>
</td></tr>

<tr><td><img src="${SITE_URL}/email/header.gif" width="600" alt="&lt;DEV+CODE/&gt; Learn. Build. Automate. Grow." style="display:block;width:100%;height:auto;border:0;color:#2dd4bf;font:700 22px/60px ${MONO};text-align:center"></td></tr>

<tr><td style="padding:28px 24px 8px">
  <span style="display:inline-block;border:1px solid ${accent};border-radius:20px;padding:5px 12px;font:700 12px/16px ${MONO};color:${accent}">${badge}</span>
  <h1 style="margin:16px 0 8px;font:700 24px/32px ${SANS};color:#f1f5f9">Hi ${esc(v.name)}, ${v.waitlisted ? "you are on the list." : "you are in!"} &#128640;</h1>
  <p style="margin:0;font:15px/24px ${SANS};color:#9aa8bd">${esc(v.status)}</p>
</td></tr>

<tr><td style="padding:16px 24px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0d1628" style="background:#0d1628;border:1px solid #1e293b;border-radius:12px">
    <tr><td style="padding:12px 16px;border-bottom:1px solid #1e293b">${dot("#f87171")}${dot("#fbbf24")}${dot("#34d399")}<span style="font:12px/12px ${MONO};color:#64748b;margin-left:8px">event.config.ts</span></td></tr>
    <tr><td style="padding:12px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${line("event", v.title)}${line("when", v.when)}${line("where", v.where)}</table></td></tr>
  </table>
</td></tr>

<tr><td style="padding:0 24px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px dashed #8b5cf6;border-radius:12px"><tr><td align="center" style="padding:16px">
    <div style="font:11px/16px ${MONO};letter-spacing:2px;color:#9aa8bd">YOUR REGISTRATION ID</div>
    <div style="font:700 26px/36px ${MONO};letter-spacing:2px;color:#2dd4bf">${esc(v.regId)}</div>
    <div style="font:12px/18px ${SANS};color:#9aa8bd">Show this ID at check-in.</div>
  </td></tr></table>
</td></tr>

<tr><td align="center" style="padding:24px">
  <a href="${esc(v.eventUrl)}" style="display:inline-block;background:#2dd4bf;border-radius:12px;padding:13px 28px;font:700 15px/20px ${SANS};color:#04111a;text-decoration:none">View event details &rarr;</a>
</td></tr>

<tr><td style="padding:0 24px 24px">
  <div style="font:700 14px/20px ${SANS};color:#f1f5f9;padding-bottom:8px">Your details</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #1e293b;border-radius:12px">${rows}</table>
</td></tr>

<tr><td align="center" bgcolor="#070b14" style="background:#070b14;border-top:3px solid #8b5cf6;padding:22px 24px;font:13px/22px ${SANS};color:#9aa8bd">
  <div style="font:13px/20px ${MONO};color:#2dd4bf">while (curious) { learn(); build(); grow(); }</div>
  <div style="padding-top:10px">Thank you for registering. See you there!<br><strong style="color:#f1f5f9">Dev+ Code Community</strong> &middot; Jabalpur, India</div>
  <div style="padding-top:12px">${social(SITE_URL, "Website")}${social(SITE.instagram, "Instagram")}${social(SITE.linkedin, "LinkedIn")}</div>
</td></tr>

</table></td></tr></table></body></html>`;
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
    "",
    "Thank you for registering. See you there!",
    "Dev+ Code Community",
    "https://www.devpluscode.com",
  ].join("\n");

  const waitlisted = reg.status === "waitlisted";
  const eventUrl = ev.slug ? `${SITE_URL}/events/${encodeURIComponent(ev.slug)}` : `${SITE_URL}/events`;
  const html = renderHtml({
    name: reg.name, title: ev.title, when, where, status, regId: reg.regId, eventUrl, waitlisted,
    // The registration ID has its own "ticket" block, so it is not repeated in the table.
    details: shown.filter(([k]) => k !== "Registration ID"),
  });

  return { subject, text, html };
}
