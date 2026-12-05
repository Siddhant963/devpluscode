/**
 * Custom 404 page.
 * Scope: Presentation only.
 */
import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false, follow: false } };

/** 404 page, noindex. */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="mt-2 text-3xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-muted">It may have moved or no longer exists.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-primary">Go home</Link>
        <Link href="/events" className="btn-ghost">Browse events</Link>
      </div>
    </div>
  );
}
