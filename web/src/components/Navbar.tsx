/**
 * Server navbar: reads the session and hands it to NavClient.
 * Scope: Presentation lives in NavClient.
 */
import { getUser } from "@/lib/auth";
import { can, type Role } from "@/lib/rbac";
import { NavClient } from "./NavClient";

/** Server navbar: reads the session so it can tell NavClient whether the user is logged in. */
export async function Navbar() {
  const user = await getUser().catch(() => null);
  const isAdmin = !!user && can(user.role as Role, "events:write");
  return <NavClient loggedIn={!!user} isAdmin={isAdmin} />;
}
