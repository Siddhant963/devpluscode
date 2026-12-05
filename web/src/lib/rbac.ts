/**
 * Role to permission table and the can() check.
 * Scope: Pure; no I/O.
 */
export const ROLES = ["member", "volunteer", "workshop_manager", "event_manager", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];
export type Permission =
  | "events:write" | "events:checkin" | "registrations:read"
  | "members:manage" | "content:write" | "inquiries:read" | "roles:assign";

const P: Record<Role, Permission[]> = {
  member: [],
  volunteer: ["events:checkin"],
  workshop_manager: ["events:write", "events:checkin", "registrations:read"],
  event_manager: ["events:write", "events:checkin", "registrations:read"],
  admin: ["events:write", "events:checkin", "registrations:read", "members:manage", "content:write", "inquiries:read"],
  super_admin: ["events:write", "events:checkin", "registrations:read", "members:manage", "content:write", "inquiries:read", "roles:assign"],
};
/**
 * Pure permission check.
 * @param role the user's role; @param perm the permission needed.
 * @returns true if the role grants it; false for unknown roles (deny by default).
 */
export const can = (role: Role, perm: Permission) => P[role]?.includes(perm) ?? false;
