import { HttpError } from "./errors";
// In-memory fixed window. Per-instance only: use Redis/Upstash if you run several instances.
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const k = `${bucket}:${ip}`, now = Date.now();
  const h = hits.get(k);
  if (!h || h.reset < now) { hits.set(k, { n: 1, reset: now + windowMs }); return; }
  if (++h.n > max) throw new HttpError(429, "Too many requests, try again shortly");
}
