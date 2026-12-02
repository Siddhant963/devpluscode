import { getUser } from "@/lib/auth";
import { NavClient } from "./NavClient";

export async function Navbar() {
  const user = await getUser().catch(() => null);
  return <NavClient loggedIn={!!user} />;
}
