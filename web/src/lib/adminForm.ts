/**
 * Pure helpers behind the admin event form, poster uploader, delete dialog and list pages.
 *
 * Responsibilities: client-side poster file checks, converting between stored events and form values (IST),
 * building the API payload, mapping API validation issues to per-field messages, and small display strings.
 * Deliberately does NOT use React, fetch or the DOM, so everything here is unit-testable and server-safe.
 */
import { utcToIstInput } from "./ist";
import type { EventType } from "./eventType";

/** Largest poster the browser will upload (5 MB). */
export const POSTER_MAX_BYTES = 5 * 1024 * 1024;
/** MIME types accepted for posters; mirrors the jpg/png/webp rule. */
export const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/**
 * Checks a chosen poster file before any network call.
 * @param file anything with the `type` and `size` of a File.
 * @returns an error message, or null when the file is acceptable.
 */
export function validatePosterFile(file: { type: string; size: number }): string | null {
  if (!(POSTER_TYPES as readonly string[]).includes(file.type)) return "Poster must be a JPG, PNG or WebP image.";
  if (file.size <= 0) return "The selected file is empty.";
  if (file.size > POSTER_MAX_BYTES) return "Poster must be 5 MB or smaller.";
  return null;
}

/** Values held by the form; strings because they come straight from inputs. */
export interface EventFormValues {
  title: string;
  type: EventType;
  startsAtIst: string;
  mode: "online" | "offline" | "hybrid";
  venue: string;
  description: string;
  published: boolean;
  posterUrl: string;
  posterPublicId: string;
}

/** Starting values for the "new event" form. */
export const EMPTY_EVENT_VALUES: EventFormValues = {
  title: "", type: "event", startsAtIst: "", mode: "offline", venue: "", description: "",
  published: true, posterUrl: "", posterPublicId: "",
};

/** Subset of a stored event needed to pre-fill the form. */
export interface StoredEvent {
  title: string;
  type?: string;
  startsAt: Date;
  mode?: string;
  venue?: string | null;
  description: string;
  status: string;
  posterUrl?: string | null;
  posterPublicId?: string | null;
}

/**
 * Converts a stored event to form values; the UTC start becomes an IST `datetime-local` string.
 * @throws RangeError if `startsAt` is an invalid Date.
 */
export function eventToFormValues(ev: StoredEvent): EventFormValues {
  return {
    title: ev.title,
    type: ev.type === "workshop" ? "workshop" : "event",
    startsAtIst: utcToIstInput(ev.startsAt),
    mode: ev.mode === "online" || ev.mode === "hybrid" ? ev.mode : "offline",
    venue: ev.venue ?? "",
    description: ev.description,
    published: ev.status === "published",
    posterUrl: ev.posterUrl ?? "",
    posterPublicId: ev.posterPublicId ?? "",
  };
}

/**
 * Builds the JSON body for POST/PATCH `/api/admin/events`. Venue is dropped for online events (it would be
 * meaningless) and empty poster fields are omitted so the server reports "poster required" itself.
 */
export function buildEventPayload(v: EventFormValues): Record<string, unknown> {
  return {
    title: v.title, type: v.type, startsAtIst: v.startsAtIst, mode: v.mode,
    description: v.description, published: v.published,
    ...(v.mode !== "online" && v.venue ? { venue: v.venue } : {}),
    ...(v.posterUrl ? { posterUrl: v.posterUrl, posterPublicId: v.posterPublicId } : {}),
  };
}

/** Key used for errors that belong to the whole form rather than one field. */
export const FORM_ERROR_KEY = "_form";

/**
 * Maps an API error body (`{error, issues?:[{path,message}]}`) to one message per field.
 * Issues keep the first message per path; a body without issues becomes a form-level error.
 * @param body parsed JSON of a failed response (any shape; unknown shapes give a generic message).
 */
export function issuesToFieldErrors(body: unknown): Record<string, string> {
  const b = (body ?? {}) as { error?: unknown; issues?: unknown };
  const out: Record<string, string> = {};
  if (Array.isArray(b.issues)) {
    for (const i of b.issues as { path?: unknown; message?: unknown }[]) {
      const key = typeof i.path === "string" && i.path ? i.path : FORM_ERROR_KEY;
      if (!(key in out) && typeof i.message === "string") out[key] = i.message;
    }
  }
  if (Object.keys(out).length === 0) out[FORM_ERROR_KEY] = typeof b.error === "string" ? b.error : "Something went wrong";
  return out;
}

/** Text of the native delete confirmation; always states how many registrations will be lost. */
export function deleteConfirmMessage(title: string, registrationCount: number): string {
  const regs = registrationCount === 1 ? "1 registration" : `${registrationCount} registrations`;
  return `Delete "${title}"? This also permanently deletes ${regs} and the poster. This cannot be undone.`;
}

/** Parses a `?page=` value into a positive integer, defaulting to 1. */
export function parsePage(value: string | string[] | undefined): number {
  const n = Math.floor(Number(Array.isArray(value) ? value[0] : value));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}
