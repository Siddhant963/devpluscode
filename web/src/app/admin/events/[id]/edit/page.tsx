/**
 * /admin/events/[id]/edit: edit form plus delete. Needs `events:write`; unknown ids give the 404 page.
 * Pre-fills the IST start from the stored UTC instant (`eventToFormValues`).
 */
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { eventToFormValues } from "@/lib/adminForm";
import { getEvent } from "@/services/events";
import { gate } from "@/components/admin/gate";
import { EventForm } from "@/components/admin/EventForm";
import { DeleteEventButton } from "@/components/admin/DeleteEventButton";

export const metadata = { title: "Edit event" };

/** @param props.params route params (a Promise in Next 16). */
export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const denied = await gate(["events:write"]);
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
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Edit event</h1>
        <DeleteEventButton id={id} title={ev.title} registrationCount={ev.registrationCount} />
      </div>
      <EventForm eventId={id} initial={eventToFormValues(ev)} />
    </section>
  );
}
