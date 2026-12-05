/**
 * Client button that calls /api/auth/logout and refreshes the page.
 * Scope: does not decide who may see it.
 */
"use client";
import { useRouter } from "next/navigation";

/** Calls POST /api/auth/logout then refreshes the page. */
export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="btn-ghost" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.refresh(); }}>
      Log out
    </button>
  );
}
