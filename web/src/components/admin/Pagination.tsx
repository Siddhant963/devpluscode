/**
 * Previous / next page links for admin lists. Server-renderable; renders nothing for a single page.
 * Deliberately does NOT fetch anything: pages pass the current page and total pages.
 */
import Link from "next/link";

/**
 * @param props.basePath path without query, e.g. `/admin/events`.
 * @param props.page current 1-based page. @param props.pages total pages.
 */
export function Pagination({ basePath, page, pages }: { basePath: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3 text-sm">
      {page > 1 ? <Link className="btn-ghost" href={`${basePath}?page=${page - 1}`}>Previous</Link> : <span />}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link className="btn-ghost" href={`${basePath}?page=${page + 1}`}>Next</Link> : <span />}
    </nav>
  );
}
