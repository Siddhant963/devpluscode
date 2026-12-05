/**
 * Cloudinary helpers built on `node:crypto` and `fetch` only (docs/ARCHITECTURE.md ADR-2, no SDK).
 *
 * Responsibilities:
 *  - `signUpload`: signs browser upload parameters so the API secret never leaves the server.
 *  - `isOwnedPosterUrl`: pins poster URLs to our cloud and folder (stops hot-linking arbitrary images).
 *  - `CloudinaryImageStore`: the `ImageStore` port; deletes an image with one signed, time-limited request.
 * Deliberately does NOT upload files (the browser does), retry, or decide whether a failed delete is fatal.
 */
import { createHash } from "node:crypto";
import { cloudinaryEnv } from "./env";
import type { ImageStore } from "@/services/ports";

/** Folder every event poster lives in; also the required public-id prefix. */
export const UPLOAD_FOLDER = "devpluscode/events";
const DESTROY_TIMEOUT_MS = 10_000;

/** What the browser needs to upload directly to Cloudinary. Never contains the API secret. */
export interface SignedUpload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/** Returns the credentials, or throws when any is missing (the feature is unusable without all three). */
function requireCredentials() {
  const { cloudName, apiKey, apiSecret } = cloudinaryEnv();
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary is not configured");
  return { cloudName, apiKey, apiSecret };
}

/**
 * Cloudinary signature: SHA-1 hex of the params sorted by name, joined as `k=v&k=v`, with the secret appended.
 * Callers must pass only the params that are actually signed (api_key, file and resource_type are excluded).
 */
function sign(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

/**
 * Signs an upload into `devpluscode/events`.
 * @param now used for the timestamp (injected so tests are deterministic); Cloudinary rejects stale ones (~1 h).
 * @returns the public upload parameters plus the signature.
 * @throws Error if Cloudinary env vars are missing.
 */
export function signUpload(now: Date = new Date()): SignedUpload {
  const { cloudName, apiKey, apiSecret } = requireCredentials();
  const timestamp = Math.floor(now.getTime() / 1000);
  const signature = sign({ folder: UPLOAD_FOLDER, timestamp }, apiSecret);
  return { cloudName, apiKey, timestamp, folder: UPLOAD_FOLDER, signature };
}

/**
 * True only for `https://res.cloudinary.com/<our cloud>/image/upload/...` URLs whose public id starts with
 * `devpluscode/events/`. A version segment (`v123/`) is allowed before the public id.
 * @returns false (never throws) for malformed URLs or when Cloudinary is not configured.
 */
export function isOwnedPosterUrl(url: string): boolean {
  const { cloudName } = cloudinaryEnv();
  if (!cloudName) return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.hostname !== "res.cloudinary.com" || u.port !== "") return false;
  // Userinfo (https://user@host/...) is never part of a genuine Cloudinary delivery URL.
  if (u.username !== "" || u.password !== "") return false;
  const prefix = `/${cloudName}/image/upload/`;
  if (!u.pathname.startsWith(prefix)) return false;
  const rest = u.pathname.slice(prefix.length).replace(/^v\d+\//, "");
  // The folder check is a security check, so refuse ".." segments explicitly rather than rely on URL normalising.
  if (!rest.startsWith(`${UPLOAD_FOLDER}/`) || rest.split("/").includes("..")) return false;
  // The folder alone is not an image: the public id after it must be non-empty with no empty segments
  // (rejects `events/`, `events//` and `events//x`).
  const id = rest.slice(UPLOAD_FOLDER.length + 1);
  return id.length > 0 && id.split("/").every((seg) => seg !== "");
}

/** `ImageStore` backed by the Cloudinary upload API (`destroy`). */
export class CloudinaryImageStore implements ImageStore {
  /**
   * Deletes one image with a single signed request (10 s timeout, no retry).
   * @param publicId Cloudinary public id, e.g. `devpluscode/events/abc`.
   * @throws Error if not configured, on timeout/network failure, or when Cloudinary answers non-2xx or not "ok".
   */
  async destroy(publicId: string): Promise<void> {
    const { cloudName, apiKey, apiSecret } = requireCredentials();
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: apiKey,
      signature: sign({ public_id: publicId, timestamp }, apiSecret),
    });
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(DESTROY_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Cloudinary destroy failed with HTTP ${res.status}`);
    const { result } = (await res.json()) as { result?: string };
    // "not found" means it is already gone, which is the state the caller wanted.
    if (result !== "ok" && result !== "not found") throw new Error(`Cloudinary destroy returned "${result}"`);
  }
}
