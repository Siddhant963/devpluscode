/**
 * Client part of the navbar: active link, mobile drawer, theme toggle.
 * Scope: Receives the session user from the server Navbar.
 */
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";
import { ThemeToggle } from "./ThemeToggle";
import { Magnetic } from "./anim/Interactive";

/** Interactive nav (mobile menu, active link). @param loggedIn switches Login/Logout links. @param isAdmin shows the Admin link. */
export function NavClient({ loggedIn, isAdmin = false }: { loggedIn: boolean; isAdmin?: boolean }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(scrollY > 12);
    on(); addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const auth = loggedIn ? (
    <>
      {isAdmin && <Link className="btn-primary" href="/admin/events" onClick={() => setOpen(false)}>Admin</Link>}
      <LogoutButton />
    </>
  ) : (
    <>
      <Link className="btn-ghost" href="/login">Log in</Link>
      <Magnetic><Link className="btn-primary" href="/signup">Join Community</Link></Magnetic>
    </>
  );

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors ${scrolled ? "border-border bg-bg/70 backdrop-blur-xl" : "border-transparent bg-transparent"}`}>
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Dev+ Code home"><Logo /></Link>
        <ul className="hidden items-center gap-1 text-sm md:flex">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}
                className={`relative rounded-lg px-3 py-2 transition-colors hover:text-text ${active(n.href) ? "text-text" : "text-muted"}`}>
                {n.label}
                <span className={`absolute inset-x-3 -bottom-0.5 h-0.5 origin-left rounded bg-accent transition-transform duration-300 ${active(n.href) ? "scale-x-100" : "scale-x-0"}`} />
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-2 md:flex">{auth}</div>
          <button className="btn-ghost !px-3 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
            {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[57px] bottom-0 z-40 overflow-y-auto bg-bg/95 px-4 py-6 backdrop-blur-xl md:hidden">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href} onClick={() => setOpen(false)} aria-current={active(n.href) ? "page" : undefined}
                className={`block rounded-xl px-4 py-3 text-lg ${active(n.href) ? "bg-surface text-accent" : "text-text"}`}>{n.label}</Link></li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-3 [&_a]:w-full [&_button]:w-full">{auth}</div>
        </div>
      )}
    </header>
  );
}
