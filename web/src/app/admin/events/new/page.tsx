/** /admin/events/new: create form. Needs `events:write`. Submission is handled by `EventForm` via the admin API. */
import { gate } from "@/components/admin/gate";
import { EventForm } from "@/components/admin/EventForm";

export const metadata = { title: "New event" };

/** Admin page to create an event; requires `events:write`, otherwise redirects/forbids. */
export default async function NewEventPage() {
  const denied = await gate(["events:write"]);
  if (denied) return denied;
  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">New event</h1>
      <EventForm />
    </section>
  );
}
