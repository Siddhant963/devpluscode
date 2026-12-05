/**
 * Site footer with navigation and social links.
 * Scope: Presentation only.
 */
import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

/** Site footer with links and social icons. */
export function Footer() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:justify-between">
        <div>
          <Logo size={32} />
          <p className="mt-2 text-sm text-muted">{SITE.tagline}</p>
          <p className="mt-1 text-sm text-muted">Jabalpur, Madhya Pradesh, India</p>
        </div>
        <ul className="flex gap-5 text-sm text-muted">
          <li><a className="hover:text-accent" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>
          <li><a className="hover:text-accent" href={SITE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li><Link className="hover:text-accent" href="/contact">Contact</Link></li>
        </ul>
      </div>
    </footer>
  );
}
