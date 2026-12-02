import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { Event, EVENT_CATEGORIES } from "@/models/Event";
import { ActivityLog } from "@/models/ActivityLog";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const GET = handle(async (req: Request) => {
  const q = new URL(req.url).searchParams;
  await connectDB();
  const filter: Record<string, unknown> = { status: "published" };
  const cat = q.get("category"); if (cat && (EVENT_CATEGORIES as readonly string[]).includes(cat)) filter.category = cat;
  const mode = q.get("mode"); if (mode && ["online", "offline", "hybrid"].includes(mode)) filter.mode = mode;
  const search = q.get("q")?.slice(0, 100); if (search) filter.title = { $regex: esc(search), $options: "i" };
  const when = q.get("when");
  if (when === "upcoming") filter.startsAt = { $gte: new Date() };
  if (when === "completed") filter.startsAt = { $lt: new Date() };
  const page = Math.max(1, Number(q.get("page")) || 1), limit = 12;
  const [items, total] = await Promise.all([
    Event.find(filter).sort({ startsAt: when === "completed" ? -1 : 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Event.countDocuments(filter),
  ]);
  return json({ items, total, page, pages: Math.ceil(total / limit) });
});

const create = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(20000),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().optional(),
  mode: z.enum(["online", "offline", "hybrid"]).default("offline"),
  venue: z.string().max(300).optional(),
  registrationDeadline: z.coerce.date().optional(),
  capacity: z.number().int().min(1).optional(),
  waitlistEnabled: z.boolean().default(true),
  status: z.enum(["draft", "published"]).default("draft"),
});

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const POST = handle(async (req: Request) => {
  const actor = await requirePermission("events:write");
  const data = create.parse(await req.json());
  await connectDB();
  let slug = slugify(data.title), n = 1;
  while (await Event.exists({ slug })) slug = `${slugify(data.title)}-${++n}`;
  const ev = await Event.create({ ...data, slug });
  await ActivityLog.create({ actor: actor._id, action: "event.create", target: ev.slug });
  return json(ev, 201);
});
