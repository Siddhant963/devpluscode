/**
 * Delete button for an event (client component).
 *
 * Responsibilities: ask for confirmation with the native `window.confirm` dialog (text built by
 * `deleteConfirmMessage`, which states the registration count), call DELETE, then refresh or leave the page.
 * Deliberately does NOT decide permissions; the API rejects users without `events:write`.
 */
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteConfirmMessage } from "@/lib/adminForm";

/**
 * @param props.id event id. @param props.title event title (shown in the dialog).
 * @param props.registrationCount registrations that will be deleted with the event.
 */
export function DeleteEventButton({ id, title, registrationCount }: { id: string; title: string; registrationCount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm(deleteConfirmMessage(title, registrationCount))) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE", signal: AbortSignal.timeout(20_000) });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return setError(data.error ?? "Delete failed");
      }
      router.push("/admin/events");
      router.refresh();
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button type="button" onClick={remove} disabled={busy} className="btn border border-red-400/60 text-red-400 hover:bg-red-400/10">
        {busy ? "Deleting…" : "Delete"}
      </button>
      <span role="alert" aria-live="assertive" className="ml-2 text-sm text-red-400">{error}</span>
    </span>
  );
}
