/**
 * Table of registrations for one event. Server-renderable (no hooks), so it can be tested with mocked rows.
 *
 * Responsibilities: show every captured field, the status, the email status and the sign-up time in IST.
 * Deliberately does NOT paginate or fetch; the page passes one page of rows. React escapes all cell text.
 * The wrapper scrolls horizontally so the 10 columns stay usable at 360 px.
 */
import { formatIst } from "@/lib/ist";

/** One registration row as returned by `listRegistrations` (extra fields are ignored). */
export interface RegistrationRow {
  regId: string;
  name: string;
  email: string;
  college?: string | null;
  phone?: string | null;
  linkedin?: string | null;
  qualification?: string | null;
  tattooStyle?: string | null;
  status: string;
  emailStatus?: string | null;
  createdAt: Date;
  eventTitle?: string;
}

const COLUMNS = ["Reg ID", "Name", "Email", "College", "Phone", "LinkedIn", "Qualification", "Tattoo style", "Status", "Email status", "Registered (IST)"];

/** @param props.items rows for the current page. @param props.showEvent adds an Event column (cross-event list). */
export function RegistrationsTable({ items, showEvent = false }: { items: RegistrationRow[]; showEvent?: boolean }) {
  const columns = showEvent ? ["Event", ...COLUMNS] : COLUMNS;
  if (items.length === 0) return <p className="text-sm text-muted">No registrations yet.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[60rem] text-left text-sm">
        <caption className="sr-only">Registrations</caption>
        <thead className="bg-surface-solid">
          <tr>{columns.map((c) => <th key={c} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">{c}</th>)}</tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.regId} className="border-t border-border align-top">
              {showEvent && <td className="px-3 py-2 font-semibold">{r.eventTitle}</td>}
              <td className="px-3 py-2 font-mono">{r.regId}</td>
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2 break-all">{r.email}</td>
              <td className="px-3 py-2">{r.college ?? "-"}</td>
              <td className="px-3 py-2">{r.phone ?? "-"}</td>
              <td className="px-3 py-2 break-all">{r.linkedin ?? "-"}</td>
              <td className="px-3 py-2">{r.qualification ?? "-"}</td>
              <td className="px-3 py-2">{r.tattooStyle ?? "-"}</td>
              <td className="px-3 py-2">{r.status}</td>
              <td className="px-3 py-2">{r.emailStatus ?? "-"}</td>
              <td className="whitespace-nowrap px-3 py-2">{formatIst(new Date(r.createdAt))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
