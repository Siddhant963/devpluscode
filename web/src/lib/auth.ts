/**
 * Session handling: signs and verifies JWT cookies, loads the current user, enforces permissions.
 * Scope: The user is reloaded from the DB on every request so role changes and suspensions apply at once.
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";
import { can, type Permission, type Role } from "./rbac";
import { connectDB } from "./db";
import { User } from "@/models/User";

const COOKIE = "dpc_session";
const key = () => new TextEncoder().encode(env().AUTH_SECRET);

import { HttpError } from "./errors";
export { HttpError };

/**
 * Signs a 7-day HS256 JWT for `userId` and stores it in an httpOnly, SameSite=Lax cookie
 * (Secure in production). Side effect: sets a response cookie. Throws if AUTH_SECRET is missing.
 */
export async function createSession(userId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(userId).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 7,
  });
}
/** Deletes the session cookie (logout). Side effect: clears a response cookie; idempotent. */
export async function destroySession() { (await cookies()).delete(COOKIE); }

/**
 * Loads the current user from the session cookie.
 * Re-reads the DB on every call so role changes and suspensions apply immediately.
 * @returns the active User document, or null when there is no/invalid/expired token, the user is gone or suspended
 *   (verification and DB errors are deliberately folded into null: callers treat it as "not logged in").
 */
export async function getUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    await connectDB();
    const u = await User.findById(payload.sub);
    return u && u.status === "active" ? u : null;
  } catch { return null; }
}
/** Like getUser() but @throws HttpError 401 when not authenticated. */
export async function requireUser() {
  const u = await getUser();
  if (!u) throw new HttpError(401, "Authentication required");
  return u;
}
/** Requires a logged-in user holding `perm`. @throws HttpError 401 (no session) or 403 (role lacks permission). @returns the user. */
export async function requirePermission(perm: Permission) {
  const u = await requireUser();
  if (!can(u.role as Role, perm)) throw new HttpError(403, "Forbidden");
  return u;
}
