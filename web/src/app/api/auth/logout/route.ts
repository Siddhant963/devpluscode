/**
 * POST /api/auth/logout: clears the session cookie.
 * Scope: does not invalidate tokens server-side (sessions are stateless JWTs).
 */
import { destroySession } from "@/lib/auth";
import { handle, json } from "@/lib/http";

export const POST = handle(async () => {
  await destroySession();
  return json({ ok: true });
});
