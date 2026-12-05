/**
 * Pure helpers for the public event UI: poster URL optimisation, description excerpts, past checks and the
 * registration form's field list and server-error mapping.
 *
 * Responsibilities: logic that components share and that unit tests can cover without a browser or database.
 * Deliberately does NOT fetch data, render anything or validate input (the server's zod schema is the authority).
 */

/** The 7 required public registration fields, in display order (matches `registrationInput` in lib/schemas.ts). */
export const REGISTER_FIELDS = [
  { name: "name", label: "Full name", type: "text", autoComplete: "name" },
  { name: "college", label: "College / organisation", type: "text", autoComplete: "organization" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
  { name: "linkedin", label: "LinkedIn profile URL", type: "text", autoComplete: "url" },
  { name: "qualification", label: "Qualification", type: "text", autoComplete: "off" },
  { name: "tattooStyle", label: "Tattoo style", type: "text", autoComplete: "off" },
] as const;

export type RegisterFieldName = (typeof REGISTER_FIELDS)[number]["name"];
export type FieldErrors = Partial<Record<RegisterFieldName, string>>;

/** Outcome of a failed register call, ready for the modal to display. */
export interface RegisterFailure {
  fieldErrors: FieldErrors;
  /** Form-level message; empty when every problem was attached to a field. */
  message: string;
}

/**
 * Turns a failed `POST /api/events/[slug]/register` response into inline messages.
 * @param status HTTP status. @param body parsed JSON body (`{ error, issues? }`), or null if it was not JSON.
 * 400 issues are mapped to their field. 409 becomes the "already registered" message; the API also uses 409 for
 * closed/full, so the server's own text is shown when it is clearly not a duplicate. Anything else is generic.
 */
export function mapRegisterError(
  status: number,
  body: { error?: string; issues?: { path: string; message: string }[] } | null,
): RegisterFailure {
  if (status === 400 && body?.issues?.length) {
    const known = new Set<string>(REGISTER_FIELDS.map((f) => f.name));
    const fieldErrors: FieldErrors = {};
    let message = "";
    for (const issue of body.issues) {
      if (known.has(issue.path)) fieldErrors[issue.path as RegisterFieldName] ??= issue.message;
      else message = message || issue.message;
    }
    return { fieldErrors, message };
  }
  if (status === 409) {
    const text = body?.error ?? "";
    const duplicate = text === "" || /already|duplicate|registered/i.test(text);
    return { fieldErrors: {}, message: duplicate ? "You are already registered for this event with this email." : text };
  }
  if (status === 429) return { fieldErrors: {}, message: "Too many attempts. Please wait a minute and try again." };
  return { fieldErrors: {}, message: "Something went wrong. Please try again." };
}

/**
 * Adds Cloudinary's `f_auto,q_auto` (best format and quality) to a delivery URL. Non-Cloudinary or already
 * transformed URLs are returned unchanged so legacy cover images keep working.
 */
export function optimisePosterUrl(url: string): string {
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (!url.startsWith("https://res.cloudinary.com/") || at < 0) return url;
  const head = url.slice(0, at + marker.length);
  const rest = url.slice(at + marker.length);
  // A first segment like `w_300,c_fill/` is already a transformation; leave it alone.
  if (/^[a-z]{1,3}_[^/]*\//.test(rest)) return url;
  return `${head}f_auto,q_auto/${rest}`;
}

/** Plain-text excerpt of at most `max` characters, cut at a word boundary with an ellipsis. */
export function excerpt(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).trimEnd()}…`;
}

/** True when the event has already started (it is then "past": no registration, no upcoming listing). */
export function isPastEvent(startsAt: string | Date, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() < now.getTime();
}
