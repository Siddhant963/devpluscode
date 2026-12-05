/**
 * Client contact form posting to /api/contact with inline success and error states.
 * Scope: Validation is repeated server-side.
 */
"use client";
import { useState } from "react";

/** Contact form posting to /api/contact; shows success or server error. */
export function ContactForm() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setState("busy"); setError("");
    const form = ev.currentTarget;
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setState("idle"); return setError(data.issues?.[0]?.message ?? data.error ?? "Something went wrong"); }
    form.reset(); setState("done");
  }

  if (state === "done") return <p role="status" className="card p-6 text-accent">Thanks! We&apos;ve received your message.</p>;
  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <label className="block text-sm">Name<input name="name" required className="input mt-1" /></label>
      <label className="block text-sm">Email<input name="email" type="email" required className="input mt-1" /></label>
      <label className="block text-sm">Topic
        <select name="type" className="input mt-1">
          <option value="general">General</option><option value="collaboration">Collaboration</option><option value="college">College partnership</option>
          <option value="sponsorship">Sponsorship</option><option value="volunteer">Volunteer</option>
        </select></label>
      <label className="block text-sm">Message<textarea name="message" required minLength={10} rows={5} className="input mt-1" /></label>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
