/**
 * GET /api/events (public, read only). Creating events moved to POST /api/admin/events.
 * `when=upcoming` and `when=completed` use the shared visibility rules in services/events.ts (published only;
 * upcoming is capped at 50, soonest first); without `when`, all published events are filterable by category/mode/q.
 */
import { connectDB } from "@/lib/db";
import { handle, json } from "@/lib/http";
import { Event, EVENT_CATEGORIES } from "@/models/Event";
import { listCompleted, listUpcoming } from "@/services/events";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PAGE_SIZE = 12;

export const GET = handle(async (req: Request) => {
  const q = new URL(req.url).searchParams;
  await connectDB();
  const when = q.get("when");
  const page = Math.max(1, Number(q.get("page")) || 1);
  if (when === "upcoming") {
    const items = await listUpcoming();
    return json({ items, total: items.length, page: 1, pages: 1 });
  }
  if (when === "completed") return json(await listCompleted(page, PAGE_SIZE));
  const filter: Record<string, unknown> = { status: "published" };
  const cat = q.get("category"); if (cat && (EVENT_CATEGORIES as readonly string[]).includes(cat)) filter.category = cat;
  const mode = q.get("mode"); if (mode && ["online", "offline", "hybrid"].includes(mode)) filter.mode = mode;
  const search = q.get("q")?.slice(0, 100); if (search) filter.title = { $regex: esc(search), $options: "i" };
  const [items, total] = await Promise.all([
    Event.find(filter).sort({ startsAt: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Event.countDocuments(filter),
  ]);
  return json({ items, total, page, pages: Math.ceil(total / PAGE_SIZE) });
});
