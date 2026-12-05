/**
 * Server-side page gate shared by the admin layout and pages.
 *
 * Responsibilities: load the session user, apply `adminAccess`, redirect to /login or return the Forbidden notice.
 * Deliberately does NOT replace API checks: this is UX, `requirePermission` in the routes is the real gate.
 */
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { adminAccess } from "@/lib/adminGuard";
import type { Permission } from "@/lib/rbac";
import { Forbidden } from "./Forbidden";

/**
 * @param perms the user needs at least one of these.
 * @returns null when access is allowed, otherwise the Forbidden element to render instead of the page.
 * Side effects: calls `redirect("/login")` (which throws) when there is no signed-in user.
 */
export async function gate(perms: readonly Permission[]): Promise<ReactNode | null> {
  const access = adminAccess(await getUser(), perms);
  if (access === "login") redirect("/login");
  return access === "forbidden" ? <Forbidden /> : null;
}
