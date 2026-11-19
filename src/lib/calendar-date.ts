/**
 * Calendar-date helpers. A calendar date is a *label* ("2026-11-21"), not an
 * instant: it has no time zone and must never be converted through the local
 * server zone. All arithmetic here goes through UTC midnight purely as a
 * counting device, which is DST-proof.
 */

export type CalendarDate = { year: number; month: number; day: number };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** "2026-11-21" → parts. Returns null for malformed *or* impossible dates. */
export function parseCalendarDate(value: string): CalendarDate | null {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;

  const [, rawYear = "", rawMonth = "", rawDay = ""] = match;
  const date = { year: Number(rawYear), month: Number(rawMonth), day: Number(rawDay) };
  const utc = new Date(Date.UTC(date.year, date.month - 1, date.day));

  // 2026-02-31 would otherwise roll over to 2026-03-03 without complaint.
  if (
    utc.getUTCFullYear() !== date.year ||
    utc.getUTCMonth() !== date.month - 1 ||
    utc.getUTCDate() !== date.day
  ) {
    return null;
  }
  return date;
}

export function formatCalendarDate(date: CalendarDate): string {
  return `${pad(date.year, 4)}-${pad(date.month)}-${pad(date.day)}`;
}

/** Shift a calendar date by whole days. Throws on a malformed input. */
export function addDays(date: string, days: number): string {
  const parsed = parseCalendarDate(date);
  if (!parsed) throw new RangeError(`Not a calendar date: ${date}`);
  const shifted = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day) + days * DAY_MS);
  return formatCalendarDate({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  });
}

/** 0 = Sunday … 6 = Saturday, independent of the server's locale. */
export function weekdayOf(date: string): number {
  const parsed = parseCalendarDate(date);
  if (!parsed) throw new RangeError(`Not a calendar date: ${date}`);
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
}

/** `count` consecutive dates starting at `from`. Empty when count ≤ 0. */
export function eachDate(from: string, count: number): string[] {
  if (!Number.isFinite(count) || count <= 0) return [];
  const dates: string[] = [];
  for (let index = 0; index < count; index += 1) dates.push(addDays(from, index));
  return dates;
}
