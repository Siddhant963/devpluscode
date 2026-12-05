/**
 * POST /api/contact: validates and stores a contact inquiry.
 * Scope: does not send email.
 */
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { handle, json } from "@/lib/http";
import { rateLimit } from "@/lib/rateLimit";
import { ContactInquiry } from "@/models/ContactInquiry";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  type: z.enum(["general", "collaboration", "college", "sponsorship", "volunteer"]).default("general"),
  message: z.string().trim().min(10).max(4000),
});

export const POST = handle(async (req: Request) => {
  rateLimit(req, "contact", 5);
  const data = schema.parse(await req.json());
  await connectDB();
  await ContactInquiry.create(data);
  return json({ ok: true }, 201);
});
