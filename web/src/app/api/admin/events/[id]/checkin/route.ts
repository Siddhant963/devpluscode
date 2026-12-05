/**
 * POST /api/admin/events/:id/checkin: marks a confirmed registration as attended (once only) and writes an audit entry.
 * Scope: Requires the events:checkin permission; does not create registrations.
 */
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { HttpError, requirePermission } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { checkIn } from "@/services/registration";
import { ActivityLog } from "@/models/ActivityLog";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const actor = await requirePermission("events:checkin");
  const { id } = await ctx.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Invalid event id");
  const { regId } = z.object({ regId: z.string().trim().min(4).max(30) }).parse(await req.json());
  await connectDB();
  const reg = await checkIn(id, regId);
  await ActivityLog.create({ actor: actor._id, action: "event.checkin", target: regId });
  return json({ name: reg.name, status: reg.status, attendedAt: reg.attendedAt });
});
