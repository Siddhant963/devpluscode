/**
 * Pure access decision for the admin area (docs/ARCHITECTURE.md section 7).
 *
 * Responsibilities: map "who is the user and what do they need" to `login`, `forbidden` or `ok`.
 * Deliberately does NOT read cookies, redirect or render: callers do that. It is UX only; every admin API
 * re-checks permissions with `requirePermission`, which is the real gate.
 */
import { can, type Permission, type Role } from "./rbac";

export type AdminAccess = "login" | "forbidden" | "ok";

/**
 * Decides whether `user` may see a page that needs any one of `perms`.
 * @param user the signed-in user (only `role` is read) or null when there is no valid session.
 * @param perms permissions that each grant access; the user needs at least one.
 * @returns "login" when there is no user, "forbidden" when none of the permissions is held, otherwise "ok".
 */
export function adminAccess(user: { role: string } | null, perms: readonly Permission[]): AdminAccess {
  if (!user) return "login";
  return perms.some((p) => can(user.role as Role, p)) ? "ok" : "forbidden";
}
