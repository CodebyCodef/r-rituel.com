import { describe, expect, it } from "vitest";
import { createGoogleCalendar } from "./calendar";
import { GoogleApiError } from "./types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function recorder(responses: Response[]) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    const next = responses.shift();
    if (!next) throw new Error("unexpected fetch");
    return next;
  }) as typeof fetch;
  return { calls, fetchImpl };
}

const base = {
  calendarId: "primary",
  getAccessToken: async () => "access-token",
};

describe("createGoogleCalendar.listBusy", () => {
  it("queries freebusy for the configured calendar and returns UTC blocks", async () => {
    const { calls, fetchImpl } = recorder([
      jsonResponse({
        calendars: {
          primary: {
            busy: [
              { start: "2026-11-21T07:00:00Z", end: "2026-11-21T07:30:00Z" },
              { start: "2026-11-21T09:00:00Z" },
            ],
          },
        },
      }),
    ]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    const busy = await calendar.listBusy({
      start: new Date("2026-11-21T00:00:00Z"),
      end: new Date("2026-11-22T00:00:00Z"),
    });

    expect(busy).toEqual([
      { start: new Date("2026-11-21T07:00:00Z"), end: new Date("2026-11-21T07:30:00Z") },
    ]);
    const call = calls[0];
    expect(call?.url).toContain("/freeBusy");
    expect(call?.init?.method).toBe("POST");
    expect((call?.init?.headers as Record<string, string>).authorization).toBe(
      "Bearer access-token",
    );
    expect(JSON.parse(String(call?.init?.body))).toEqual({
      timeMin: "2026-11-21T00:00:00.000Z",
      timeMax: "2026-11-22T00:00:00.000Z",
      items: [{ id: "primary" }],
    });
  });

  it("treats a missing calendar entry as no busy blocks", async () => {
    const { fetchImpl } = recorder([jsonResponse({ calendars: {} })]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(
      calendar.listBusy({ start: new Date(0), end: new Date(1) }),
    ).resolves.toEqual([]);
  });

  it("throws a typed error carrying the HTTP status", async () => {
    const { fetchImpl } = recorder([jsonResponse({ error: { message: "unauthorised" } }, 401)]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(
      calendar.listBusy({ start: new Date(0), end: new Date(1) }),
    ).rejects.toBeInstanceOf(GoogleApiError);
  });
});

describe("createGoogleCalendar.createEvent", () => {
  it("invites the customer and asks Google to email them", async () => {
    const { calls, fetchImpl } = recorder([jsonResponse({ id: "evt_1" })]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    const event = await calendar.createEvent({
      summary: "R-Rituel — İlk görüşme",
      description: "Konu: Kariyer",
      start: new Date("2026-11-21T07:30:00Z"),
      end: new Date("2026-11-21T08:00:00Z"),
      timezone: "Europe/Istanbul",
      attendee: { email: "ayse@example.com", name: "Ayşe" },
    });

    expect(event.id).toBe("evt_1");
    const call = calls[0];
    expect(call?.url).toContain("/calendars/primary/events");
    expect(call?.url).toContain("sendUpdates=all");
    expect(call?.init?.method).toBe("POST");
    expect(JSON.parse(String(call?.init?.body))).toMatchObject({
      start: { dateTime: "2026-11-21T07:30:00.000Z", timeZone: "Europe/Istanbul" },
      end: { dateTime: "2026-11-21T08:00:00.000Z", timeZone: "Europe/Istanbul" },
      attendees: [{ email: "ayse@example.com", displayName: "Ayşe" }],
    });
  });

  it("encodes the calendar id in the path", async () => {
    const { calls, fetchImpl } = recorder([jsonResponse({ id: "evt_2" })]);
    const calendar = createGoogleCalendar({
      ...base,
      calendarId: "abc@group.calendar.google.com",
      fetch: fetchImpl,
    });

    await calendar.createEvent({
      summary: "s",
      description: "",
      start: new Date(0),
      end: new Date(1),
      timezone: "UTC",
      attendee: { email: "a@b.co", name: "A" },
    });

    expect(calls[0]?.url).toContain(
      "calendars/abc%40group.calendar.google.com/events",
    );
  });
});

describe("createGoogleCalendar.deleteEvent", () => {
  it("deletes with notifications so the customer is told", async () => {
    const { calls, fetchImpl } = recorder([new Response(null, { status: 204 })]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await calendar.deleteEvent("evt_1");

    expect(calls[0]?.init?.method).toBe("DELETE");
    expect(calls[0]?.url).toContain("/events/evt_1");
    expect(calls[0]?.url).toContain("sendUpdates=all");
  });

  it("treats an already-deleted event as success", async () => {
    const { fetchImpl } = recorder([new Response(null, { status: 410 })]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(calendar.deleteEvent("gone")).resolves.toBeUndefined();
  });
});

describe("createGoogleCalendar.getEvent", () => {
  it("returns the event's UTC start and end and encodes the id", async () => {
    const { calls, fetchImpl } = recorder([
      jsonResponse({
        id: "evt_1",
        start: { dateTime: "2026-11-21T07:30:00+03:00" },
        end: { dateTime: "2026-11-21T08:00:00+03:00" },
      }),
    ]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(calendar.getEvent("evt 1")).resolves.toEqual({
      start: "2026-11-21T04:30:00.000Z",
      end: "2026-11-21T05:00:00.000Z",
    });
    expect(calls[0]?.init?.method).toBe("GET");
    expect(calls[0]?.url).toContain("/events/evt%201");
  });

  it("returns null when the event has been deleted", async () => {
    for (const status of [404, 410]) {
      const { fetchImpl } = recorder([new Response(null, { status })]);
      const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });
      await expect(calendar.getEvent("gone")).resolves.toBeNull();
    }
  });

  it("returns null for a cancelled event returned with HTTP 200", async () => {
    const { fetchImpl } = recorder([
      jsonResponse({
        id: "evt_1",
        status: "cancelled",
        start: { dateTime: "2026-11-21T07:30:00+03:00" },
        end: { dateTime: "2026-11-21T08:00:00+03:00" },
      }),
    ]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(calendar.getEvent("evt_1")).resolves.toBeNull();
  });

  it("throws a typed error carrying the HTTP status for other failures", async () => {
    const { fetchImpl } = recorder([jsonResponse({ error: { message: "denied" } }, 403)]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(calendar.getEvent("evt_1")).rejects.toBeInstanceOf(GoogleApiError);
  });

  it("throws when Google returns no start time", async () => {
    const { fetchImpl } = recorder([jsonResponse({ id: "evt_1", end: { dateTime: "2026-11-21T05:00:00Z" } })]);
    const calendar = createGoogleCalendar({ ...base, fetch: fetchImpl });

    await expect(calendar.getEvent("evt_1")).rejects.toThrow("no start/end");
  });
});
