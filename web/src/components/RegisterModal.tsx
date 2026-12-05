/**
 * Register button + native <dialog> registration form (public, no login).
 *
 * Responsibilities: open/close the dialog (showModal gives the focus trap and Escape for free; a click on the
 * backdrop closes it), post the 7 required fields plus a hidden honeypot to /api/events/[slug]/register, show
 * inline per-field errors in aria-live regions, and show the registration id on success.
 * Deliberately does NOT validate beyond the browser's `required`: the server's zod schema is the authority and its
 * issues are mapped back to fields by `mapRegisterError`.
 */
"use client";
import { useRef, useState } from "react";
import { REGISTER_FIELDS, mapRegisterError, type FieldErrors } from "@/lib/publicEvents";

type Success = { regId: string; status: string };

/** @param props.slug event slug used in the API URL. @param props.title event title shown as the dialog heading. */
export function RegisterModal({ slug, title }: { slug: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState<Success | null>(null);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError("");
    const body = Object.fromEntries(new FormData(ev.currentTarget).entries());
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(slug)}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) return setDone(data as Success);
      const failure = mapRegisterError(res.status, data);
      setErrors(failure.fieldErrors);
      setFormError(failure.message);
    } catch {
      setFormError("Network problem. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  // The dialog has no padding, so a click whose target is the dialog itself (not its content) hit the backdrop.
  const onBackdrop = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  };

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => dialog.current?.showModal()}>Register</button>
      <dialog
        ref={dialog}
        onClick={onBackdrop}
        aria-labelledby={`reg-title-${slug}`}
        className="reg-dialog m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-surface-solid p-0 text-text backdrop:bg-black/60"
      >
        <div className="max-h-[90svh] overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={`reg-title-${slug}`} className="text-lg font-semibold">Register: {title}</h2>
            <button type="button" className="btn-ghost px-3 py-1" onClick={() => dialog.current?.close()} aria-label="Close">✕</button>
          </div>

          {done ? (
            <div className="mt-4" role="status">
              <p className="font-medium text-accent">{done.status === "waitlisted" ? "You're on the waitlist." : "You're registered!"}</p>
              <p className="mt-1 text-sm">Registration ID: <strong>{done.regId}</strong></p>
              <p className="mt-1 text-sm text-muted">A confirmation email is on its way.</p>
              <button type="button" className="btn-primary mt-5" onClick={() => dialog.current?.close()}>Done</button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              {REGISTER_FIELDS.map((f) => (
                <div key={f.name}>
                  <label htmlFor={`${slug}-${f.name}`} className="block text-sm">{f.label}</label>
                  <input
                    id={`${slug}-${f.name}`} name={f.name} type={f.type} autoComplete={f.autoComplete} required
                    aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`${slug}-${f.name}-error`}
                    className="input mt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                  <p id={`${slug}-${f.name}-error`} aria-live="polite" className="mt-1 text-xs text-red-400">{errors[f.name]}</p>
                </div>
              ))}
              {/* Honeypot: invisible to people and assistive tech; bots that fill it get a fake success. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <p role="alert" aria-live="assertive" className="text-sm text-red-400">{formError}</p>
              <button className="btn-primary w-full" disabled={busy}>{busy ? "Registering…" : "Submit registration"}</button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
