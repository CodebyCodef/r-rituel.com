import { describe, expect, it, vi } from "vitest";
import { createBooking, cancelBooking, getAvailability, getBooking, type BookingDeps } from "./booking";
import { GoogleApiError, type AppointmentRow } from "./google/types";
import { createFakeCalendar, createFakeLedger, type FakeCalendar, type FakeLedger } from "./testing/fakes";
import type { BusinessConfig } from "@/config/booking";

/**
 * Fixed clock and fixed zone so every assertion is a literal.
 * Istanbul is UTC+3 year-round, so 10:00 local is 07:00Z.
 */
const now = new Date("2026-11-01T00:00:00Z");

const config: BusinessConfig = {
  timezone: "Europe/Istanbul",
  noticeMinutes: 0,
  horizonDays: 14,
  services: [
    { id: "intro-30", name: "İlk görüşme", durationMinutes: 30, bufferAfterMinutes: 0 },
  ],
  hoursByWeekday: { 6: [{ start: "10:00", end: "12:00" }] },
};

/** The fakes carry spies (`events`, `rows`, failure switches) the service never sees. */
type TestDeps = BookingDeps & { calendar: FakeCalendar; ledger: FakeLedger };

function deps(overrides: Partial<BookingDeps> = {}): TestDeps {
  const base: TestDeps = {
    calendar: createFakeCalendar(),
    ledger: createFakeLedger(),
    config,
    now: () => now,
    newId: () => "bkg_test_1",
    newToken: () => "token_test_1",
    siteUrl: "https://rrituel.com",
  };
  return { ...base, ...overrides } as TestDeps;
}

const validInput = {
  serviceId: "intro-30",
  startsAt: "2026-11-21T07:30:00.000Z",
  name: "Ayşe Yılmaz",
  email: "ayse@example.com",
  phone: "+90 555 000 00 00",
  topic: "Kariyer geçişi",
};

describe("createBooking", () => {
  it("creates the calendar event first, then the ledger row", async () => {
    const d = deps();
    const result = await createBooking(d, validInput);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(d.calendar.events.size).toBe(1);
    const event = [...d.calendar.events.values()][0];
    expect(event?.attendee).toBe("ayse@example.com");
    expect(event?.start.toISOString()).toBe("2026-11-21T07:30:00.000Z");
    expect(event?.end.toISOString()).toBe("2026-11-21T08:00:00.000Z");

    expect(d.ledger.rows).toHaveLength(1);
    const row = d.ledger.rows[0] as AppointmentRow;
    expect(row.status).toBe("confirmed");
    expect(row.service).toBe("intro-30");
    expect(row.startsAt).toBe("2026-11-21T07:30:00.000Z");
    expect(row.timezone).toBe("Europe/Istanbul");
    expect(row.cancelToken).toBe("token_test_1");
    expect(result.value.manageUrl).toBe(
      "https://rrituel.com/booking/bkg_test_1?token=token_test_1",
    );
    expect(result.value.created).toBe(true);
  });

  it("rejects bad input without touching Google", async () => {
    const d = deps();
    const result = await createBooking(d, { ...validInput, email: "not-an-email" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("invalid_input");
    if (result.error.code !== "invalid_input") return;
    expect(result.error.fields.email).toBeTruthy();
    expect(d.calendar.events.size).toBe(0);
    expect(d.ledger.rows).toHaveLength(0);
  });

  it("rejects an unknown service", async () => {
    const d = deps();
    const result = await createBooking(d, { ...validInput, serviceId: "nope" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("unknown_service");
  });

  it("refuses a time that is not on the slot grid", async () => {
    const d = deps();
    const result = await createBooking(d, { ...validInput, startsAt: "2026-11-21T07:07:00.000Z" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("slot_not_available");
    expect(d.calendar.events.size).toBe(0);
  });

  it("refuses a slot the calendar reports as busy", async () => {
    const d = deps();
    d.calendar.busy = [
      { start: new Date("2026-11-21T07:00:00Z"), end: new Date("2026-11-21T08:00:00Z") },
    ];
    const result = await createBooking(d, validInput);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("slot_not_available");
    expect(d.calendar.events.size).toBe(0);
    expect(d.ledger.rows).toHaveLength(0);
  });

  it("refuses a slot in the past", async () => {
    const d = deps({ now: () => new Date("2026-11-21T09:00:00Z") });
    const result = await createBooking(d, validInput);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("slot_in_past");
  });

  it("deletes the event when the ledger write fails, so the two never drift", async () => {
    const d = deps();
    d.ledger.failNextAppend = true;
    const result = await createBooking(d, validInput);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("upstream_error");
    expect(d.calendar.events.size).toBe(0);
    expect(d.calendar.deleted).toHaveLength(1);
    expect(d.ledger.rows).toHaveLength(0);
  });

  it("returns the existing booking for a repeated idempotency key", async () => {
    const d = deps({ newId: (() => { let n = 0; return () => `bkg_${++n}`; })() });
    const input = { ...validInput, idempotencyKey: "key-1" };

    const first = await createBooking(d, input);
    const second = await createBooking(d, input);

    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.value.created).toBe(false);
    expect(second.value.booking.id).toBe(first.value.booking.id);
    expect(d.calendar.events.size).toBe(1);
    expect(d.ledger.rows).toHaveLength(1);
  });
});

describe("getAvailability", () => {
  it("only offers days that have working hours", async () => {
    const d = deps();
    const result = await getAvailability(d, {
      serviceId: "intro-30",
      from: "2026-11-20",
      days: 3,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // 2026-11-21 is a Saturday, the only configured weekday.
    expect(result.value.days.map((day) => day.date)).toEqual(["2026-11-21"]);
    expect(result.value.days[0]?.slots).toHaveLength(4);
    expect(result.value.days[0]?.slots[0]?.start).toBe("2026-11-21T07:00:00.000Z");
  });

  it("removes slots that overlap a busy block", async () => {
    const d = deps();
    d.calendar.busy = [
      { start: new Date("2026-11-21T07:00:00Z"), end: new Date("2026-11-21T07:30:00Z") },
    ];
    const result = await getAvailability(d, {
      serviceId: "intro-30",
      from: "2026-11-21",
      days: 1,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.days[0]?.slots.map((slot) => slot.start)).toEqual([
      "2026-11-21T07:30:00.000Z",
      "2026-11-21T08:00:00.000Z",
      "2026-11-21T08:30:00.000Z",
    ]);
  });

  it("fails loudly when Google is unreachable instead of offering blind slots", async () => {
    const d = deps();
    d.calendar.failListBusy = true;
    const result = await getAvailability(d, {
      serviceId: "intro-30",
      from: "2026-11-21",
      days: 1,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("upstream_error");
  });

  it("hands the original auth error to the operator hook", async () => {
    const upstream = new GoogleApiError("token expired", 401);
    const onUpstreamError = vi.fn();
    const d = deps({ onUpstreamError });
    d.calendar.listBusy = async () => {
      throw upstream;
    };

    const result = await getAvailability(d, {
      serviceId: "intro-30",
      from: "2026-11-21",
      days: 1,
    });

    expect(result.ok).toBe(false);
    expect(onUpstreamError).toHaveBeenCalledExactlyOnceWith(upstream);
  });
});

describe("cancelBooking", () => {
  async function booked() {
    const d = deps();
    const result = await createBooking(d, validInput);
    if (!result.ok) throw new Error("setup failed");
    return { d, booking: result.value.booking };
  }

  it("deletes the event and marks the row cancelled", async () => {
    const { d, booking } = await booked();
    const result = await cancelBooking(d, { id: booking.id, token: "token_test_1" });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("cancelled");
    expect(d.calendar.events.size).toBe(0);
    expect(d.ledger.rows[0]?.status).toBe("cancelled");
  });

  it("refuses a wrong token and leaves the appointment alone", async () => {
    const { d, booking } = await booked();
    const result = await cancelBooking(d, { id: booking.id, token: "wrong" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("unauthorised");
    expect(d.calendar.events.size).toBe(1);
    expect(d.ledger.rows[0]?.status).toBe("confirmed");
  });

  it("is not destructive when called twice", async () => {
    const { d, booking } = await booked();
    await cancelBooking(d, { id: booking.id, token: "token_test_1" });
    const second = await cancelBooking(d, { id: booking.id, token: "token_test_1" });

    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.error.code).toBe("already_cancelled");
    expect(d.calendar.deleted).toHaveLength(1);
  });

  it("reports an unknown id as not found", async () => {
    const d = deps();
    const result = await cancelBooking(d, { id: "bkg_missing", token: "x" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("not_found");
  });
});

describe("getBooking", () => {
  it("returns the appointment for the right token and hides it otherwise", async () => {
    const d = deps();
    const created = await createBooking(d, validInput);
    if (!created.ok) throw new Error("setup failed");

    const ok = await getBooking(d, { id: created.value.booking.id, token: "token_test_1" });
    const denied = await getBooking(d, { id: created.value.booking.id, token: "wrong" });

    expect(ok.ok).toBe(true);
    expect(denied.ok).toBe(false);
    if (denied.ok) return;
    expect(denied.error.code).toBe("unauthorised");
  });
});
