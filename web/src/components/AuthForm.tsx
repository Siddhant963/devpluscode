/**
 * Client form shared by login and signup; posts to /api/auth/* and redirects on success.
 * Scope: No session handling beyond the API call.
 */
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { can, type Role } from "@/lib/rbac";

/** Login/signup form posting JSON to /api/auth/*. @param mode which form to render. Shows server errors inline. */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault(); setBusy(true); setError("");
    const body = Object.fromEntries(new FormData(ev.currentTarget).entries());
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.issues?.[0]?.message ?? data.error ?? "Something went wrong");
    // Event managers and admins land on the admin area; the server still enforces permissions.
    router.push(can(data.role as Role, "events:write") ? "/admin/events" : "/events"); router.refresh();
  }

  return (
    <form onSubmit={submit} className="card mx-auto mt-16 max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-bold">{mode === "login" ? "Log in" : "Join Dev+ Code"}</h1>
      {mode === "signup" && <label className="block text-sm">Name<input name="name" required minLength={2} autoComplete="name" className="input mt-1" /></label>}
      <label className="block text-sm">Email<input name="email" type="email" required autoComplete="email" className="input mt-1" /></label>
      <label className="block text-sm">Password<input name="password" type="password" required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} className="input mt-1" /></label>
      {mode === "signup" && <label className="block text-sm">College (optional)<input name="college" className="input mt-1" /></label>}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
    </form>
  );
}
