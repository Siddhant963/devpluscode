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

export async function createSession(userId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(userId).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 7,
  });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

/** Loads the user from the DB on every request so role changes and suspensions apply immediately. */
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
export async function requireUser() {
  const u = await getUser();
  if (!u) throw new HttpError(401, "Authentication required");
  return u;
}
export async function requirePermission(perm: Permission) {
  const u = await requireUser();
  if (!can(u.role as Role, perm)) throw new HttpError(403, "Forbidden");
  return u;
}
