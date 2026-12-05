/**
 * POST /api/auth/login: verifies credentials, sets the session cookie.
 * Scope: Rate limited; never reveals which of email/password was wrong.
 */
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { createSession, HttpError } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { rateLimit } from "@/lib/rateLimit";
import { User } from "@/models/User";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) });
// Used to keep timing similar when the email is unknown.
const DUMMY = bcrypt.hashSync("dummy-password", 12);

export const POST = handle(async (req: Request) => {
  rateLimit(req, "login", 8);
  const { email, password } = schema.parse(await req.json());
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
  if (!user || !ok || user.status !== "active") throw new HttpError(401, "Invalid email or password");
  await createSession(String(user._id));
  return json({ id: user._id, name: user.name, email: user.email, role: user.role });
});
