/**
 * Visible breadcrumb trail plus BreadcrumbList JSON-LD.
 * Scope: Presentation only.
 */
import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { breadcrumbLd } from "@/lib/seo";

/** Visible breadcrumb trail plus BreadcrumbList JSON-LD. @param items ordered {name, path}. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
      <JsonLd data={breadcrumbLd(all)} />
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((it, i) => (
          <li key={it.path} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {i === all.length - 1 ? <span aria-current="page" className="text-text">{it.name}</span> : <Link className="hover:text-accent" href={it.path}>{it.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
