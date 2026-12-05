/**
 * IST (Asia/Kolkata) time helper (NFR-7, ADR-10).
 *
 * - `istInputToUtc()` turns a `datetime-local` string typed in IST into a UTC `Date`.
 * - `utcToIstInput()` is its inverse, for pre-filling `datetime-local` inputs.
 * - `formatIst()` formats a Date with an explicit `timeZone: "Asia/Kolkata"`.
 *
 * Deliberately does NOT read the process/browser time zone: results must be identical on any
 * server TZ. Does not handle other zones or locales beyond en-IN display formatting.
 */

const IST_TIME_ZONE = "Asia/Kolkata";
/** IST is a fixed UTC+05:30 and India has no DST, so plain offset arithmetic is exact. */
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const INPUT_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Converts an IST wall-clock string (`YYYY-MM-DDTHH:mm` or with `:ss`) to a UTC Date.
 * @param input value from a `datetime-local` input, interpreted as IST.
 * @returns the corresponding instant as a Date.
 * @throws RangeError if the string is malformed or not a real calendar date/time.
 */
export function istInputToUtc(input: string): Date {
  const m = INPUT_RE.exec(input);
  if (!m) throw new RangeError(`Invalid IST date-time "${input}": expected YYYY-MM-DDTHH:mm`);
  const [y, mo, d, h, mi, s] = m.slice(1).map((v) => (v === undefined ? 0 : Number(v)));
  // Build as if the wall clock were UTC, then shift back by the IST offset.
  const wall = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  // Date.UTC silently rolls over (e.g. Feb 30 -> Mar 2), so compare fields to reject those.
  if (
    wall.getUTCFullYear() !== y || wall.getUTCMonth() !== mo - 1 || wall.getUTCDate() !== d ||
    wall.getUTCHours() !== h || wall.getUTCMinutes() !== mi || wall.getUTCSeconds() !== s
  ) {
    throw new RangeError(`Invalid IST date-time "${input}": not a real date`);
  }
  return new Date(wall.getTime() - IST_OFFSET_MS);
}

/**
 * Converts a UTC Date to an IST `YYYY-MM-DDTHH:mm` string for `datetime-local` inputs.
 * @throws RangeError if `date` is an invalid Date.
 */
export function utcToIstInput(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date");
  // Shifting then reading UTC fields yields IST wall-clock fields, independent of process TZ.
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * Formats a Date for display in IST, e.g. "5 Jan 2027, 6:30 pm".
 * @param date instant to format.
 * @param options Intl options overriding the default date+time style (timeZone is always IST).
 * @throws RangeError if `date` is an invalid Date.
 */
export function formatIst(date: Date, options?: Intl.DateTimeFormatOptions): string {
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date");
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
    timeZone: IST_TIME_ZONE,
  }).format(date);
}
