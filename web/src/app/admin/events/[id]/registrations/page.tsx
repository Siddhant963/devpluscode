/**
 * /admin/events/[id]/registrations: paginated (50 per page) registrations for one event.
 * Needs `registrations:read`; unknown ids give the 404 page. Read-only.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { formatIst } from "@/lib/ist";
import { parsePage } from "@/lib/adminForm";
import { getEvent } from "@/services/events";
import { listRegistrations } from "@/services/registration";
import { gate } from "@/components/admin/gate";
import { RegistrationsTable, type RegistrationRow } from "@/components/admin/RegistrationsTable";
import { Pagination } from "@/components/admin/Pagination";

export const metadata = { title: "Registrations" };

/** @param props.params route params. @param props.searchParams `?page=` (1-based). */
export default async function RegistrationsPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }>;
}) {
  const denied = await gate(["registrations:read"]);
  if (denied) return denied;
  const { id } = await params;
  await connectDB();
  let ev;
  try {
    ev = await getEvent(id);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
  const { items, total, page, pages } = await listRegistrations(id, parsePage((await searchParams).page));
  return (
    <section>
      <p className="text-sm"><Link className="underline" href="/admin/events">&larr; All events</Link></p>
      <h1 className="mt-2 text-2xl font-bold break-words">Registrations: {ev.title}</h1>
      <p className="mb-4 text-sm text-muted">{formatIst(ev.startsAt)} IST · {total} total</p>
      <RegistrationsTable items={items as unknown as RegistrationRow[]} />
      <Pagination basePath={`/admin/events/${id}/registrations`} page={page} pages={pages} />
    </section>
  );
}
