/**
 * POST /api/auth/signup: creates a member account and signs it in.
 * Scope: Rate limited; always creates role=member, a role can never be chosen by the caller.
 */
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { createSession, HttpError } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { rateLimit } from "@/lib/rateLimit";
import { User } from "@/models/User";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  college: z.string().trim().max(150).optional(),
});

export const POST = handle(async (req: Request) => {
  rateLimit(req, "signup", 10);
  const data = schema.parse(await req.json());
  await connectDB();
  if (await User.exists({ email: data.email })) throw new HttpError(409, "An account with this email already exists");
  // role is never taken from the request body: public signups are always "member".
  const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 12), role: "member" });
  await createSession(String(user._id));
  return json({ id: user._id, name: user.name, email: user.email, role: user.role }, 201);
});
