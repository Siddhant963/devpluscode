/**
 * Admin area layout: requires a signed-in user holding an admin permission, with a small section nav.
 *
 * Responsibilities: redirect anonymous users to /login and show a forbidden notice to users with no admin permission.
 * Deliberately does NOT enforce per-page permissions (each page calls `gate`) or secure data: the admin APIs are
 * the real gate (docs/ARCHITECTURE.md section 7). Never indexed by search engines.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import { gate } from "@/components/admin/gate";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };
/** Depends on cookies and the database, so never prerender. */
export const dynamic = "force-dynamic";

/** Permissions that grant entry to the admin area at all. */
const ADMIN_PERMISSIONS = ["events:write", "registrations:read"] as const;

/**
 * @param props.children the admin page.
 * @returns the page inside the admin shell, or the forbidden notice. Redirects to /login when signed out.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const denied = await gate(ADMIN_PERMISSIONS);
  if (denied) return denied;
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6">
      <nav aria-label="Admin" className="mb-6 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/events" className="btn-ghost">Events</Link>
        <Link href="/admin/events/new" className="btn-ghost">New event</Link>
        <Link href="/admin/registrations" className="btn-ghost">Registrations</Link>
      </nav>
      {children}
    </div>
  );
}
