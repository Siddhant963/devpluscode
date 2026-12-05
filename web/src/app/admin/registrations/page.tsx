/**
 * /admin/registrations: every registration across all events, newest first, paginated.
 * Needs `registrations:read`. Read-only; per-event lists live at /admin/events/[id]/registrations.
 */
import { connectDB } from "@/lib/db";
import { parsePage } from "@/lib/adminForm";
import { listAllRegistrations } from "@/services/registration";
import { gate } from "@/components/admin/gate";
import { RegistrationsTable, type RegistrationRow } from "@/components/admin/RegistrationsTable";
import { Pagination } from "@/components/admin/Pagination";

export const metadata = { title: "All registrations" };

/** @param props.searchParams `?page=` (1-based). */
export default async function AllRegistrationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const denied = await gate(["registrations:read"]);
  if (denied) return denied;
  await connectDB();
  const { items, total, page, pages } = await listAllRegistrations(parsePage((await searchParams).page));
  return (
    <section>
      <h1 className="text-2xl font-bold">All registrations</h1>
      <p className="mb-4 text-sm text-muted">{total} total</p>
      <RegistrationsTable items={items as unknown as RegistrationRow[]} showEvent />
      <Pagination basePath="/admin/registrations" page={page} pages={pages} />
    </section>
  );
}
