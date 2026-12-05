/**
 * /admin/events: every event and workshop (any status) with type, status, IST start, public link and actions.
 * Needs `events:write`. Deliberately does NOT mutate directly: edit/delete go through the admin API.
 */
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { formatIst } from "@/lib/ist";
import { parsePage } from "@/lib/adminForm";
import { listAdmin } from "@/services/events";
import { gate } from "@/components/admin/gate";
import { DeleteEventButton } from "@/components/admin/DeleteEventButton";
import { Pagination } from "@/components/admin/Pagination";

export const metadata = { title: "Manage events" };

/** @param props.searchParams `?page=` (1-based). */
export default async function AdminEventsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const denied = await gate(["events:write"]);
  if (denied) return denied;
  await connectDB();
  const { items, page, pages } = await listAdmin(parsePage((await searchParams).page));
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Events &amp; workshops</h1>
        <Link href="/admin/events/new" className="btn-primary">New event</Link>
      </div>
      {items.length === 0 ? <p className="text-sm text-muted">Nothing yet. Create the first event.</p> : (
        <ul className="space-y-3">
          {items.map((e) => {
            const id = String(e._id);
            return (
              <li key={id} className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{e.title}</p>
                  <p className="text-sm text-muted">
                    {e.type} · {e.status} · {formatIst(e.startsAt)} IST · {e.registrationCount} registered
                  </p>
                  <p className="text-sm"><Link className="underline" href={`/events/${e.slug}`}>Registration link: /events/{e.slug}</Link></p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link className="btn-ghost" href={`/admin/events/${id}/registrations`}>Registrations</Link>
                  <Link className="btn-ghost" href={`/admin/events/${id}/edit`}>Edit</Link>
                  <DeleteEventButton id={id} title={e.title} registrationCount={e.registrationCount} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination basePath="/admin/events" page={page} pages={pages} />
    </section>
  );
}
