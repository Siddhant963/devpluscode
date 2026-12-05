/**
 * GET /api/admin/events/[id]/registrations?page=: paginated registrations (50 per page, newest first) plus the
 * event's title and start. Needs `registrations:read`; 404 for an unknown event.
 */
import { connectDB } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { getEvent } from "@/services/events";
import { listRegistrations } from "@/services/registration";

export const GET = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requirePermission("registrations:read");
  const { id } = await ctx.params;
  await connectDB();
  const ev = await getEvent(id);
  const page = await listRegistrations(id, Number(new URL(req.url).searchParams.get("page")));
  return json({ event: { title: ev.title, startsAt: ev.startsAt }, ...page });
});
