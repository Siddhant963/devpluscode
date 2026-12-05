/**
 * GET /api/auth/me: returns the signed-in user, or null.
 * Scope: Read-only.
 */
import { getUser } from "@/lib/auth";
import { handle, json } from "@/lib/http";

export const GET = handle(async () => {
  const u = await getUser();
  return json(u ? { id: u._id, name: u.name, email: u.email, role: u.role } : null);
});
