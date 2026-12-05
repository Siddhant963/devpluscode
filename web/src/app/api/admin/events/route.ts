/**
 * /api/admin/events: GET lists every event (any status, paginated, with registration counts); POST creates one.
 * Both need `events:write` (401 no session, 403 lacking it). POST requires a JSON body and returns 201 with the event;
 * invalid input is 400. Deliberately holds no business rules (services/events.ts).
 */
import { connectDB } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { handle, json, requireJson } from "@/lib/http";
import { createEvent, listAdmin } from "@/services/events";
import { ActivityLog } from "@/models/ActivityLog";

export const GET = handle(async (req: Request) => {
  await requirePermission("events:write");
  await connectDB();
  return json(await listAdmin(Number(new URL(req.url).searchParams.get("page"))));
});

export const POST = handle(async (req: Request) => {
  const actor = await requirePermission("events:write");
  requireJson(req);
  await connectDB();
  const ev = await createEvent(await req.json());
  await ActivityLog.create({ actor: actor._id, action: "event.create", target: ev.slug });
  return json(ev, 201);
});
