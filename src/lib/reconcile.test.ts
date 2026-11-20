import { describe, expect, it } from "vitest";
import { GoogleApiError, type AppointmentRow } from "./google/types";
import { createFakeCalendar, createFakeLedger } from "./testing/fakes";
import { reconcile } from "./reconcile";

function row(overrides: Partial<AppointmentRow> = {}): AppointmentRow {
  return {
    id: "bkg_1",
    createdAt: "2026-11-20T10:00:00.000Z",
    status: "confirmed",
    service: "intro-30",
    startsAt: "2026-11-21T07:30:00.000Z",
    endsAt: "2026-11-21T08:00:00.000Z",
    timezone: "Europe/Istanbul",
    name: "Ayşe",
    email: "ayse@example.com",
    phone: "",
    topic: "",
    calendarEventId: "evt_1",
    cancelToken: "token_1",
    notes: "",
    idempotencyKey: "",
    ...overrides,
  };
}

function setup(rows: AppointmentRow[], eventStarts: Record<string, string> = {}) {
  const calendar = createFakeCalendar();
  const ledger = createFakeLedger();
  ledger.rows.push(...rows);
  for (const [id, start] of Object.entries(eventStarts)) {
    calendar.events.set(id, {
      id,
      summary: "R-Rituel",
      description: "",
      start: new Date(start),
      end: new Date(new Date(start).getTime() + 30 * 60_000),
      attendee: "ayse@example.com",
    });
  }
  return { calendar, ledger };
}

const NOW = () => new Date("2026-11-21T12:00:00.000Z");

describe("reconcile", () => {
  it("marks a row cancelled when its calendar event has been deleted", async () => {
    const { calendar, ledger } = setup([row()]);

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result).toEqual({ scanned: 1, cancelled: 1, moved: 0, errors: 0 });
    expect(ledger.rows[0]?.status).toBe("cancelled");
  });

  it("marks a row moved when the calendar event start changed", async () => {
    const { calendar, ledger } = setup([row()], {
      evt_1: "2026-11-21T09:00:00.000Z",
    });

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result).toEqual({ scanned: 1, cancelled: 0, moved: 1, errors: 0 });
    expect(ledger.rows[0]?.status).toBe("moved");
  });

  it("leaves a matching row untouched", async () => {
    const { calendar, ledger } = setup([row()], {
      evt_1: "2026-11-21T07:30:00.000Z",
    });

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result).toEqual({ scanned: 1, cancelled: 0, moved: 0, errors: 0 });
    expect(ledger.rows[0]?.status).toBe("confirmed");
  });

  it("skips a row with no calendar event id", async () => {
    const { calendar, ledger } = setup([row({ calendarEventId: "" })]);

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result).toEqual({ scanned: 0, cancelled: 0, moved: 0, errors: 0 });
  });

  it("queries rows since now minus the given lookback hours", async () => {
    const { calendar, ledger } = setup([]);
    const underlying = ledger.listConfirmed.bind(ledger);
    const captured: { cutoff?: Date } = {};
    ledger.listConfirmed = async (since) => {
      captured.cutoff = since;
      return underlying(since);
    };

    await reconcile({ calendar, ledger, now: NOW, lookbackHours: 6 });

    expect(captured.cutoff?.toISOString()).toBe("2026-11-21T06:00:00.000Z");
  });

  it("uses a 24-hour lookback by default", async () => {
    const recent = row({ id: "bkg_recent", startsAt: "2026-11-20T13:00:00.000Z" });
    const stale = row({ id: "bkg_stale", startsAt: "2026-11-20T11:00:00.000Z" });
    const { calendar, ledger } = setup([recent, stale]);

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result.scanned).toBe(1);
    expect(ledger.rows.find((candidate) => candidate.id === "bkg_recent")?.status).toBe("cancelled");
    expect(ledger.rows.find((candidate) => candidate.id === "bkg_stale")?.status).toBe("confirmed");
  });

  it("counts a per-row failure and still processes the other rows", async () => {
    const { calendar, ledger } = setup([
      row({ id: "bkg_bad", calendarEventId: "evt_bad" }),
      row({ id: "bkg_good" }),
    ]);
    const underlying = calendar.getEvent.bind(calendar);
    calendar.getEvent = async (id) => {
      if (id === "evt_bad") throw new Error("calendar unavailable for this row");
      return underlying(id);
    };

    const result = await reconcile({ calendar, ledger, now: NOW });

    expect(result).toEqual({ scanned: 2, cancelled: 1, moved: 0, errors: 1 });
    expect(ledger.rows.find((candidate) => candidate.id === "bkg_good")?.status).toBe("cancelled");
  });

  it("propagates a Google auth failure instead of counting it", async () => {
    const { calendar, ledger } = setup([row()]);
    calendar.getEvent = async () => {
      throw new GoogleApiError("token expired", 401);
    };

    await expect(reconcile({ calendar, ledger, now: NOW })).rejects.toBeInstanceOf(GoogleApiError);
    expect(ledger.rows[0]?.status).toBe("confirmed");
  });

  it("propagates a 400 invalid_grant refresh-token failure", async () => {
    const { calendar, ledger } = setup([row()]);
    calendar.getEvent = async () => {
      throw new GoogleApiError("OAuth token refresh: invalid_grant", 400, "invalid_grant");
    };

    await expect(reconcile({ calendar, ledger, now: NOW })).rejects.toMatchObject({
      isAuthFailure: true,
    });
    expect(ledger.rows[0]?.status).toBe("confirmed");
  });
});
