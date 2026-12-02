import { z } from "zod";
import QRCode from "qrcode";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { rateLimit } from "@/lib/rateLimit";
import { registerForEvent, cancelRegistration } from "@/services/registration";

const body = z.object({ answers: z.record(z.string(), z.string().max(1000)).default({}) });

export const POST = handle(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  rateLimit(req, "register", 20);
  const user = await requireUser();
  const { slug } = await ctx.params;
  const { answers } = body.parse(await req.json().catch(() => ({})));
  await connectDB();
  const reg = await registerForEvent(slug, user, answers);
  // QR encodes only the registration ID; check-in is authorised server-side.
  const qr = reg.status === "confirmed" ? await QRCode.toDataURL(reg.regId, { margin: 1, width: 240 }) : null;
  return json({ regId: reg.regId, status: reg.status, qr }, 201);
});

export const DELETE = handle(async (req: Request) => {
  const user = await requireUser();
  const { regId } = z.object({ regId: z.string().min(4).max(30) }).parse(await req.json());
  await connectDB();
  await cancelRegistration(regId, user._id);
  return json({ ok: true });
});
