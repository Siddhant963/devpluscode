import Link from "next/link";
import { getUser } from "@/lib/auth";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";

export async function Navbar() {
  const user = await getUser().catch(() => null);
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/80 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Dev+ Code home"><Logo /></Link>
        <ul className="flex items-center gap-1 text-sm text-muted">
          {NAV.map((n) => (
            <li key={n.href}><Link className="rounded-lg px-3 py-2 hover:text-text" href={n.href}>{n.label}</Link></li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link className="btn-ghost" href="/login">Log in</Link>
              <Link className="btn-primary" href="/signup">Join</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
