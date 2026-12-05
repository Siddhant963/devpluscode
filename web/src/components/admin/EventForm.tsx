/**
 * Create / edit form for events and workshops (client component).
 *
 * Responsibilities: collect the fields, upload the poster via `PosterUploader`, submit JSON to the admin API
 * (POST when no `eventId`, PATCH otherwise) and show per-field errors announced with aria-live.
 * Deliberately does NOT validate business rules: the server (zod) is the authority, the form only echoes its issues.
 * Dates are typed and shown in IST (the club's zone) regardless of the browser's time zone.
 */
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EMPTY_EVENT_VALUES, FORM_ERROR_KEY, buildEventPayload, issuesToFieldErrors, type EventFormValues } from "@/lib/adminForm";
import { PosterUploader } from "./PosterUploader";

/** Error line placed under a field; always rendered so screen readers announce changes (aria-live). */
function FieldError({ id, message }: { id: string; message?: string }) {
  return <p id={id} aria-live="polite" className="mt-1 min-h-4 text-sm text-red-400">{message ?? ""}</p>;
}

/**
 * @param props.initial values to pre-fill (defaults to an empty new event).
 * @param props.eventId id of the event being edited; omit to create.
 */
export function EventForm({ initial = EMPTY_EVENT_VALUES, eventId }: { initial?: EventFormValues; eventId?: string }) {
  const router = useRouter();
  const [v, setV] = useState<EventFormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof EventFormValues>(k: K, val: EventFormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  /** aria wiring shared by every input. */
  const a11y = (k: string) => ({ "aria-describedby": `${k}-error`, "aria-invalid": errors[k] ? true : undefined });

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await fetch(eventId ? `/api/admin/events/${eventId}` : "/api/admin/events", {
        method: eventId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildEventPayload(v)),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) return setErrors(issuesToFieldErrors(await res.json().catch(() => ({}))));
      router.push("/admin/events");
      router.refresh();
    } catch {
      setErrors({ [FORM_ERROR_KEY]: "Network problem. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card max-w-2xl space-y-4 p-4 sm:p-6">
      <div>
        <label htmlFor="title" className="block text-sm font-medium">Title</label>
        <input id="title" name="title" required value={v.title} onChange={(e) => set("title", e.target.value)} className="input mt-1" {...a11y("title")} />
        <FieldError id="title-error" message={errors.title} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="block text-sm font-medium">Type</label>
          <select id="type" value={v.type} onChange={(e) => set("type", e.target.value as EventFormValues["type"])} className="input mt-1" {...a11y("type")}>
            <option value="event">Event</option>
            <option value="workshop">Workshop</option>
          </select>
          <FieldError id="type-error" message={errors.type} />
        </div>
        <div>
          <label htmlFor="mode" className="block text-sm font-medium">Mode</label>
          <select id="mode" value={v.mode} onChange={(e) => set("mode", e.target.value as EventFormValues["mode"])} className="input mt-1" {...a11y("mode")}>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <FieldError id="mode-error" message={errors.mode} />
        </div>
      </div>

      <div>
        <label htmlFor="startsAtIst" className="block text-sm font-medium">Starts (IST, Indian Standard Time)</label>
        <input id="startsAtIst" type="datetime-local" required value={v.startsAtIst} onChange={(e) => set("startsAtIst", e.target.value)} className="input mt-1" {...a11y("startsAtIst")} />
        <FieldError id="startsAtIst-error" message={errors.startsAtIst} />
      </div>

      {v.mode !== "online" && (
        <div>
          <label htmlFor="venue" className="block text-sm font-medium">Venue</label>
          <input id="venue" value={v.venue} onChange={(e) => set("venue", e.target.value)} className="input mt-1" {...a11y("venue")} />
          <FieldError id="venue-error" message={errors.venue} />
        </div>
      )}

      <div>
        <label htmlFor="description" className="block text-sm font-medium">Description</label>
        <textarea id="description" required rows={6} value={v.description} onChange={(e) => set("description", e.target.value)} className="input mt-1" {...a11y("description")} />
        <FieldError id="description-error" message={errors.description} />
      </div>

      <PosterUploader
        value={v.posterUrl ? { url: v.posterUrl, publicId: v.posterPublicId } : null}
        onChange={(p) => setV((prev) => ({ ...prev, posterUrl: p.url, posterPublicId: p.publicId }))}
        altText={v.title}
        error={errors.posterUrl ?? errors.posterPublicId}
      />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} />
        Published (visible on the public site)
      </label>

      <p role="alert" aria-live="assertive" className="min-h-5 text-sm text-red-400">{errors[FORM_ERROR_KEY] ?? ""}</p>
      <button className="btn-primary w-full sm:w-auto" disabled={busy}>{busy ? "Saving…" : eventId ? "Save changes" : "Create"}</button>
    </form>
  );
}
