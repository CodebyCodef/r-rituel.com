import type { Interval } from "@/lib/slots";
import type {
  AppointmentRow,
  CalendarGateway,
  LedgerGateway,
  NewCalendarEvent,
} from "@/lib/google/types";

/**
 * In-memory doubles for the two gateways.
 *
 * They are exported (not defined inside the test file) because the route and
 * page tests will need the same pair, and two copies of a fake is how fakes start
 * disagreeing with reality.
 */

export type FakeEvent = {
  id: string;
  summary: string;
  description: string;
  start: Date;
  end: Date;
  attendee: string;
};

export type FakeCalendar = CalendarGateway & {
  events: Map<string, FakeEvent>;
  busy: Interval[];
  deleted: string[];
  failListBusy: boolean;
};

export function createFakeCalendar(): FakeCalendar {
  const events = new Map<string, FakeEvent>();
  const deleted: string[] = [];
  let sequence = 0;

  const api: FakeCalendar = {
    events,
    busy: [],
    deleted,
    failListBusy: false,

    async listBusy() {
      if (api.failListBusy) throw new Error("freebusy unavailable");
      return api.busy.map((block) => ({ start: new Date(block.start), end: new Date(block.end) }));
    },

    async getEvent(id: string) {
      const event = events.get(id);
      if (!event) return null;
      return { start: event.start.toISOString(), end: event.end.toISOString() };
    },

    async createEvent(input: NewCalendarEvent) {
      sequence += 1;
      const id = `evt_${sequence}`;
      events.set(id, {
        id,
        summary: input.summary,
        description: input.description,
        start: input.start,
        end: input.end,
        attendee: input.attendee.email,
      });
      return { id };
    },

    async deleteEvent(id: string) {
      deleted.push(id);
      events.delete(id);
    },
  };

  return api;
}

export type FakeLedger = LedgerGateway & {
  rows: AppointmentRow[];
  /** Set to make the next append fail once, to exercise the compensation path. */
  failNextAppend: boolean;
};

export function createFakeLedger(): FakeLedger {
  const rows: AppointmentRow[] = [];

  const api: FakeLedger = {
    rows,
    failNextAppend: false,

    async append(row: AppointmentRow) {
      if (api.failNextAppend) {
        api.failNextAppend = false;
        throw new Error("sheets append failed");
      }
      rows.push({ ...row });
    },

    async findById(id: string) {
      return rows.find((row) => row.id === id) ?? null;
    },

    async findByIdempotencyKey(key: string) {
      return rows.find((row) => row.idempotencyKey !== "" && row.idempotencyKey === key) ?? null;
    },

    async listConfirmed(since: Date) {
      const cutoff = since.getTime();
      return rows.filter((row) => {
        const start = Date.parse(row.startsAt);
        return row.status === "confirmed" && !Number.isNaN(start) && start >= cutoff;
      });
    },

    async updateStatus(id: string, status: AppointmentRow["status"]) {
      const row = rows.find((candidate) => candidate.id === id);
      if (row) row.status = status;
    },

    async deleteRow(id: string) {
      const index = rows.findIndex((candidate) => candidate.id === id);
      if (index !== -1) rows.splice(index, 1);
    },

    async ensureHeader() {
      // The fake has no header; nothing to do.
    },
  };

  return api;
}
