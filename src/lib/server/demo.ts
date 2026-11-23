import { businessConfig } from "@/config/booking";
import type { BookingDeps } from "@/lib/booking";
import { eachDate, parseCalendarDate, weekdayOf } from "@/lib/calendar-date";
import { createBookingId, createCancelToken } from "@/lib/ids";
import { resolveSiteUrl } from "@/lib/site-url";
import { calendarDateInZone, zonedWallTimeToInstant, type Interval } from "@/lib/slots";
import { createFakeCalendar, createFakeLedger } from "@/lib/testing/fakes";

/**
 * Demo mode: a calendar and a ledger in memory, so the booking UI can be used
 * before the advisor's Google OAuth exists.
 *
 * Two rules keep this honest rather than a mock that lies:
 *
 * 1. Real credentials always win. `bookingMode()` only reaches this module when
 *    Google is not configured.
 * 2. Every response built from these deps carries `demo: true`, and the UI says
 *    out loud that the calendar is an example and the slot is not booked. The
 *    confirmation screen repeats it, so nobody waits for an invitation that was
 *    never sent.
 *
 * The store is per server process: fine for a preview, deliberately not durable.
 * The doubles in `lib/testing/fakes` are reused so the demo cannot drift from the
 * behaviour the tests pin down.
 */

export function isDemoMode(): boolean {
  const flag = process.env.BOOKING_DEMO?.trim();
  if (flag === "1") return true;
  if (flag === "0") return false;
  // Development is a preview by default; a production build is not.
  return process.env.NODE_ENV !== "production";
}

type MemoryStore = {
  calendar: ReturnType<typeof createFakeCalendar>;
  ledger: ReturnType<typeof createFakeLedger>;
};

let store: MemoryStore | null = null;

export function createDemoBookingDeps(): BookingDeps {
  const memory = memoryStore();

  return {
    calendar: memory.calendar,
    ledger: memory.ledger,
    config: businessConfig,
    now: () => new Date(),
    newId: createBookingId,
    newToken: createCancelToken,
    siteUrl: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  };
}

function memoryStore(): MemoryStore {
  if (store) return store;

  const calendar = createFakeCalendar();
  const ledger = createFakeLedger();

  // A slot that has been taken must stop being offered. In production the real
  // calendar reports its own events as busy; the fake does not, so the demo keeps
  // its busy blocks in step with the events it creates and removes.
  const createEvent = calendar.createEvent.bind(calendar);
  const deleteEvent = calendar.deleteEvent.bind(calendar);

  calendar.createEvent = async (input) => {
    const event = await createEvent(input);
    calendar.busy = [...calendar.busy, { start: input.start, end: input.end }];
    return event;
  };

  calendar.deleteEvent = async (id) => {
    const event = calendar.events.get(id);
    await deleteEvent(id);
    if (event) {
      calendar.busy = calendar.busy.filter(
        (block) => block.start.getTime() !== event.start.getTime(),
      );
    }
  };

  calendar.busy = sampleBusy(businessConfig.timezone);
  store = { calendar, ledger };
  return store;
}

const DEMO_HORIZON_DAYS = 45;

/**
 * A handful of fixed blocks a week, so the demo calendar visibly filters slots
 * instead of pretending every hour is free.
 */
function sampleBusy(zone: string): Interval[] {
  const today = calendarDateInZone(new Date(), zone);
  const blocks: Interval[] = [];

  eachDate(today, DEMO_HORIZON_DAYS).forEach((date, index) => {
    const calendarDate = parseCalendarDate(date);
    if (!calendarDate) return;

    const weekday = weekdayOf(date);
    const block =
      weekday === 1
        ? { hour: 12, minute: 0, minutes: 60 }
        : weekday === 3
          ? { hour: 15, minute: 30, minutes: 60 }
          : weekday === 5
            ? { hour: 10, minute: 0, minutes: 60 }
            : index % 9 === 4
              ? { hour: 16, minute: 0, minutes: 60 }
              : null;

    if (!block) return;

    const start = zonedWallTimeToInstant(
      calendarDate.year,
      calendarDate.month,
      calendarDate.day,
      block.hour,
      block.minute,
      zone,
    );

    blocks.push({ start, end: new Date(start.getTime() + block.minutes * 60_000) });
  });

  return blocks;
}
