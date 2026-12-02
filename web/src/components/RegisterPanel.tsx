"use client";
import Link from "next/link";
import { useState } from "react";

type Field = { key: string; label: string; required?: boolean };
type Result = { regId: string; status: string; qr: string | null };

export function RegisterPanel({ slug, loggedIn, fields }: { slug: string; loggedIn: boolean; fields: Field[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  if (!loggedIn) return <p className="mt-4 text-sm"><Link className="text-accent underline" href="/login">Log in</Link> or <Link className="text-accent underline" href="/signup">create an account</Link> to register.</p>;

  if (result) return (
    <div className="mt-4" role="status">
      <p className="font-medium text-accent">{result.status === "confirmed" ? "You're registered!" : "You're on the waitlist."}</p>
      <p className="mt-1 text-sm text-muted">Registration ID: {result.regId}</p>
      {result.qr && <img src={result.qr} alt={`Check-in QR code for ${result.regId}`} width={180} height={180} className="mt-3 rounded-lg bg-white p-1" />}
    </div>
  );

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setError("");
    const answers = Object.fromEntries(new FormData(ev.currentTarget).entries()) as Record<string, string>;
    const res = await fetch(`/api/events/${slug}/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Something went wrong");
    setResult(data);
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      {fields.map((f) => (
        <label key={f.key} className="block text-sm">{f.label}{f.required && " *"}
          <input name={f.key} required={f.required} className="input mt-1" />
        </label>
      ))}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Registering…" : "Register"}</button>
    </form>
  );
}
