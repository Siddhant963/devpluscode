/**
 * Poster picker for the event form (client component).
 *
 * Responsibilities: check the file (type, 5 MB) before any request, fetch a signature from the admin sign route,
 * upload straight to Cloudinary (no 4.5 MB serverless body limit, secret stays on the server), report the resulting
 * url + public_id to the parent, show a preview with alt text and allow replacing the image.
 * Deliberately does NOT delete the previous image: the server does that when the event is saved or deleted, so an
 * abandoned form never destroys the poster that is still live.
 */
"use client";
import { useState } from "react";
import { validatePosterFile, POSTER_TYPES } from "@/lib/adminForm";

/** The uploaded poster. */
export interface Poster { url: string; publicId: string }

/** Upload timeout: large phone photos over slow links need time, but never hang forever. */
const UPLOAD_TIMEOUT_MS = 60_000;

/** Shape of POST /api/admin/uploads/sign. */
interface Signature { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }

/**
 * Uploads one file to Cloudinary using a server-made signature.
 * @throws Error with a user-readable message when signing or the upload fails.
 */
async function uploadPoster(file: File): Promise<Poster> {
  const signRes = await fetch("/api/admin/uploads/sign", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(15_000),
  });
  const sign = (await signRes.json().catch(() => ({}))) as Partial<Signature> & { error?: string };
  if (!signRes.ok || !sign.cloudName) throw new Error(sign.error ?? "Could not start the upload");
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", String(sign.apiKey));
  body.set("timestamp", String(sign.timestamp));
  body.set("folder", String(sign.folder));
  body.set("signature", String(sign.signature));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, {
    method: "POST", body, signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; public_id?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url || !data.public_id) throw new Error(data.error?.message ?? "Upload failed");
  return { url: data.secure_url, publicId: data.public_id };
}

/**
 * @param props.value current poster or null.
 * @param props.onChange called with the new poster after a successful upload.
 * @param props.altText description used for the preview image (the event title).
 * @param props.error server-side validation message for the poster, shown with the local one.
 */
export function PosterUploader({ value, onChange, altText, error }: {
  value: Poster | null; onChange: (p: Poster) => void; altText: string; error?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");

  async function pick(ev: React.ChangeEvent<HTMLInputElement>) {
    const input = ev.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const problem = validatePosterFile(file);
    setLocalError(problem ?? "");
    if (problem) { input.value = ""; return; }
    setBusy(true);
    try {
      onChange(await uploadPoster(file));
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  const message = localError || error || "";
  return (
    <div>
      <label htmlFor="poster" className="block text-sm font-medium">Poster (JPG, PNG or WebP, max 5 MB)</label>
      {value && (
        // Plain <img>: a transient preview of a just-uploaded remote file gains nothing from next/image optimisation.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value.url} alt={altText ? `Poster preview for ${altText}` : "Poster preview"} className="mt-2 max-h-64 w-full max-w-xs rounded-xl border border-border object-contain" />
      )}
      <input
        id="poster" type="file" accept={POSTER_TYPES.join(",")} onChange={pick} disabled={busy}
        aria-describedby="poster-error" aria-invalid={message ? true : undefined} className="input mt-2"
      />
      <p className="mt-1 text-xs text-muted">{busy ? "Uploading…" : value ? "Choose a file to replace the poster." : "No poster yet."}</p>
      <p id="poster-error" aria-live="polite" className="mt-1 min-h-4 text-sm text-red-400">{message}</p>
    </div>
  );
}
