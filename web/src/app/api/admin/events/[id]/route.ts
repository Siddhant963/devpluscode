/**
 * /api/admin/events/[id]: GET one event (with registrationCount), PATCH a partial update, DELETE with cascade.
 * All need `events:write`; PATCH requires a JSON body. DELETE returns `{ ok, deletedRegistrations }`.
 * 404 for an unknown id. Business rules live in services/events.ts.
 */
import { connectDB } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { handle, json, requireJson } from "@/lib/http";
import { getImageStore } from "@/lib/deps";
import { deleteEvent, getEvent, updateEvent } from "@/services/events";
import { ActivityLog } from "@/models/ActivityLog";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  await requirePermission("events:write");
  const { id } = await ctx.params;
  await connectDB();
  return json(await getEvent(id));
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const actor = await requirePermission("events:write");
  requireJson(req);
  const { id } = await ctx.params;
  await connectDB();
  const ev = await updateEvent(id, await req.json(), getImageStore());
  await ActivityLog.create({ actor: actor._id, action: "event.update", target: ev.slug });
  return json(ev);
});

export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  const actor = await requirePermission("events:write");
  requireJson(req);
  const { id } = await ctx.params;
  await connectDB();
  const { deletedRegistrations } = await deleteEvent(id, getImageStore());
  await ActivityLog.create({ actor: actor._id, action: "event.delete", target: id, meta: { deletedRegistrations } });
  return json({ ok: true, deletedRegistrations });
});
