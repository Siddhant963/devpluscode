/**
 * zod schemas for the two input boundaries of the events feature (docs/ARCHITECTURE.md section 5).
 *
 * Responsibilities:
 *  - `eventInput`: admin create/update payload. Converts the IST date string to a UTC `Date` (NFR-5) and derives
 *    `category` from `type`; enforces venue (unless online) and poster (when published).
 *  - `registrationInput`: public sign-up payload with the NFR-4 limits, lowercased email, normalised phone and a
 *    honeypot.
 * Deliberately does NOT touch the database, check that a poster URL belongs to our Cloudinary account (that is the
 * service's job), or check capacity/deadlines.
 */
import { z } from "zod";
import { istInputToUtc } from "./ist";
import { EVENT_TYPES, categoryForType } from "./eventType";

/** True when `value` parses as an absolute https URL. */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** True when `value` is a real IST wall-clock string accepted by `istInputToUtc`. */
function isIstInput(value: string): boolean {
  try {
    istInputToUtc(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Admin event input. Output has `startsAt` (UTC Date) and `category` instead of `startsAtIst`.
 * Parse with `eventInput.parse` / `safeParse`; a ZodError carries per-field issues for the API's 400.
 */
export const eventInput = z
  .object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(20000),
    type: z.enum(EVENT_TYPES).default("event"),
    startsAtIst: z.string().trim().refine(isIstInput, "Enter a valid IST date and time (YYYY-MM-DDTHH:mm)"),
    mode: z.enum(["online", "offline", "hybrid"]).default("offline"),
    venue: z.string().trim().max(300).optional(),
    posterUrl: z.string().trim().max(500).optional(),
    posterPublicId: z.string().trim().max(300).optional(),
    published: z.boolean().default(true),
    capacity: z.number().int().min(1).optional(),
  })
  .superRefine((v, ctx) => {
    // Online events have no physical place; offline and hybrid ones need one so attendees can find it.
    if (v.mode !== "online" && !v.venue) {
      ctx.addIssue({ code: "custom", path: ["venue"], message: "Venue is required unless the event is online" });
    }
    // A public card without a poster looks broken, so only unpublished items may omit it.
    if (v.published && !v.posterUrl) {
      ctx.addIssue({ code: "custom", path: ["posterUrl"], message: "A poster is required to publish" });
    }
    if (v.posterUrl && !isHttpsUrl(v.posterUrl)) {
      ctx.addIssue({ code: "custom", path: ["posterUrl"], message: "Poster URL must be an https URL" });
    }
  })
  // Safe: startsAtIst was already validated by isIstInput, so istInputToUtc cannot throw here.
  .transform(({ startsAtIst, ...rest }) => ({
    ...rest,
    startsAt: istInputToUtc(startsAtIst),
    category: categoryForType(rest.type),
  }));
export type EventInput = z.output<typeof eventInput>;

/** Phone: drop spaces/dashes first, then require 7-15 digits with an optional leading "+". */
const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, "Enter a valid phone number (7-15 digits, optional +)"));

/**
 * Public registration input (NFR-4). `website` is a honeypot: humans never see it, bots fill it. A non-empty value
 * fails validation with an issue on `website`, which the route turns into a silent fake success.
 */
export const registrationInput = z.object({
  name: z.string().trim().min(2).max(100),
  college: z.string().trim().min(2).max(150),
  // Lowercase before validating: storage and the unique index are case-insensitive by lowercased storage (FR-13).
  email: z.string().trim().max(254).toLowerCase().pipe(z.email("Enter a valid email address")),
  phone,
  linkedin: z.string().trim().min(3).max(200),
  qualification: z.string().trim().min(2).max(100),
  tattooStyle: z.string().trim().min(2).max(100),
  website: z.string().max(0, "Invalid submission").optional(),
});
export type RegistrationInput = z.output<typeof registrationInput>;
