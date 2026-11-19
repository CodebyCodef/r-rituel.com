import { formatCalendarDate, parseCalendarDate } from "./calendar-date";

export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  bufferAfterMinutes: number;
};

export type Interval = { start: Date; end: Date };

/** A wall-clock opening window, e.g. { start: "10:00", end: "18:00" }. */
export type TimeWindow = { start: string; end: string };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partsInZone(date: Date, zone: string): ZonedParts {
  const parts = formatterFor(zone).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((part) => part.type === type);
    return found ? Number(found.value) : 0;
  };
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    // Some engines render midnight as "24" with hourCycle h23.
    hour: read("hour") % 24,
    minute: read("minute"),
    second: read("second"),
  };
}

/** Offset of `zone` at `date`, in milliseconds (east of UTC is positive). */
function offsetMs(date: Date, zone: string): number {
  const parts = partsInZone(date, zone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const truncated = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - truncated;
}

/** The calendar date an instant falls on, read in `zone`. */
export function calendarDateInZone(instant: Date, zone: string): string {
  return formatCalendarDate(partsInZone(instant, zone));
}

/**
 * Turn a wall-clock reading in `zone` into the UTC instant it names.
 *
 * Two passes: the first guess can land on the wrong side of a DST change, so the
 * offset is re-read at the guessed instant and applied again. Ambiguous times
 * (the repeated hour when clocks go back) resolve to the earlier instant.
 */
export function zonedWallTimeToInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  zone: string,
): Date {
  const naive = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstGuess = naive - offsetMs(new Date(naive), zone);
  const secondGuess = naive - offsetMs(new Date(firstGuess), zone);
  return new Date(Math.floor(secondGuess / 1000) * 1000);
}

/** Midnight opening the given calendar day, in `zone`. */
export function startOfDayInstant(date: string, zone: string): Date {
  const parsed = parseCalendarDate(date);
  if (!parsed) throw new RangeError(`Not a calendar date: ${date}`);
  return zonedWallTimeToInstant(parsed.year, parsed.month, parsed.day, 0, 0, zone);
}

function parseTime(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

export type GenerateDaySlotsInput = {
  /** Calendar date in the business zone, "YYYY-MM-DD". */
  date: string;
  zone: string;
  service: Service;
  windows: TimeWindow[];
  /** Blocks the calendar reports as busy, already in UTC. */
  busy: Interval[];
  /** The instant "now" is evaluated at, so tests and requests agree. */
  now: Date;
  /** How far ahead a slot must be, in minutes. */
  noticeMinutes: number;
};

/**
 * Every bookable slot for one calendar day, in UTC, sorted.
 *
 * Pure: the caller supplies `now` and the busy blocks, so this is testable and
 * cannot hide a network call. Slots are stepped by duration + buffer and dropped
 * when they overlap a busy block, fall inside the notice window, or would end
 * after the window closes.
 */
export function generateDaySlots(input: GenerateDaySlotsInput): Interval[] {
  const { date, zone, service, windows, busy, now, noticeMinutes } = input;
  const calendar = parseCalendarDate(date);
  if (!calendar) return [];

  const durationMs = service.durationMinutes * 60_000;
  const stepMs = (service.durationMinutes + service.bufferAfterMinutes) * 60_000;
  if (durationMs <= 0 || stepMs <= 0) return [];

  const earliest = now.getTime() + noticeMinutes * 60_000;
  const slots: Interval[] = [];

  for (const window of windows) {
    const from = parseTime(window.start);
    const to = parseTime(window.end);
    if (!from || !to) continue;

    const windowStart = zonedWallTimeToInstant(
      calendar.year,
      calendar.month,
      calendar.day,
      from.hour,
      from.minute,
      zone,
    ).getTime();
    const windowEnd = zonedWallTimeToInstant(
      calendar.year,
      calendar.month,
      calendar.day,
      to.hour,
      to.minute,
      zone,
    ).getTime();
    if (windowEnd <= windowStart) continue;

    for (let start = windowStart; start + durationMs <= windowEnd; start += stepMs) {
      const end = start + durationMs;
      if (start < earliest) continue;
      const overlaps = busy.some(
        (block) => start < block.end.getTime() && end > block.start.getTime(),
      );
      if (overlaps) continue;
      slots.push({ start: new Date(start), end: new Date(end) });
    }
  }

  return slots.sort((a, b) => a.start.getTime() - b.start.getTime());
}
