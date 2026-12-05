/**
 * Public registration endpoint: POST /api/events/[slug]/register (no login needed).
 *
 * Responsibilities: per-IP rate limit, honeypot, zod validation (400 with per-field issues), call the service,
 * return 201 { regId, status, emailStatus }. Errors map via `handle()` (404/409/429).
 * Deliberately does NOT cancel registrations (the old DELETE was removed) or hold business rules.
 */
import { connectDB } from "@/lib/db";
import { getMailer } from "@/lib/deps";
import { handle, json } from "@/lib/http";
import { rateLimit } from "@/lib/rateLimit";
import { registrationInput } from "@/lib/schemas";
import { newRegId } from "@/services/rules";
import { registerAndNotify } from "@/services/registration";

/** Registrations allowed per IP per minute: generous for shared college networks, tight for scripts. */
const MAX_PER_MINUTE = 10;

export const POST = handle(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  rateLimit(req, "register", MAX_PER_MINUTE);
  const body: unknown = await req.json().catch(() => ({}));
  const honeypot = (body as { website?: unknown } | null)?.website;
  if (typeof honeypot === "string" && honeypot !== "") {
    // Bots get a believable success so they do not adapt; nothing is saved or mailed.
    return json({ regId: newRegId(), status: "confirmed", emailStatus: "skipped" }, 201);
  }
  const registration = registrationInput.parse(body);
  const { slug } = await ctx.params;
  await connectDB();
  const { reg, emailStatus } = await registerAndNotify({ slug, registration }, { mailer: getMailer() });
  return json({ regId: reg.regId, status: reg.status, emailStatus }, 201);
});
