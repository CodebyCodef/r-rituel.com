import { describe, expect, it } from "vitest";
import { generateDaySlots, zonedWallTimeToInstant } from "./slots";

const service = {
  id: "intro-30",
  name: "İlk görüşme",
  durationMinutes: 30,
  bufferAfterMinutes: 0,
};

const window = [{ start: "10:00", end: "12:00" }];

const iso = (dates: { start: Date }[]) => dates.map((s) => s.start.toISOString());

describe("zonedWallTimeToInstant", () => {
  it("maps Istanbul wall time to the correct UTC instant", () => {
    expect(zonedWallTimeToInstant(2026, 11, 21, 10, 0, "Europe/Istanbul").toISOString()).toBe(
      "2026-11-21T07:00:00.000Z",
    );
  });

  it("respects a DST transition in another zone", () => {
    // Europe/Berlin: CET (+1) before 2026-03-29, CEST (+2) from 02:00 that day.
    expect(zonedWallTimeToInstant(2026, 3, 28, 10, 0, "Europe/Berlin").toISOString()).toBe(
      "2026-03-28T09:00:00.000Z",
    );
    expect(zonedWallTimeToInstant(2026, 3, 29, 10, 0, "Europe/Berlin").toISOString()).toBe(
      "2026-03-29T08:00:00.000Z",
    );
  });
});

describe("generateDaySlots", () => {
  const base = {
    zone: "Europe/Istanbul",
    service,
    windows: window,
    busy: [],
    noticeMinutes: 0,
    now: new Date("2026-11-01T00:00:00Z"),
  };

  it("fills a window edge to edge", () => {
    const slots = generateDaySlots({ ...base, date: "2026-11-21" });
    expect(iso(slots)).toEqual([
      "2026-11-21T07:00:00.000Z",
      "2026-11-21T07:30:00.000Z",
      "2026-11-21T08:00:00.000Z",
      "2026-11-21T08:30:00.000Z",
    ]);
    expect(slots.at(-1)?.end.toISOString()).toBe("2026-11-21T09:00:00.000Z");
  });

  it("drops slots that overlap a busy block", () => {
    const slots = generateDaySlots({
      ...base,
      date: "2026-11-21",
      busy: [
        {
          start: new Date("2026-11-21T07:30:00Z"),
          end: new Date("2026-11-21T08:00:00Z"),
        },
      ],
    });
    expect(iso(slots)).toEqual([
      "2026-11-21T07:00:00.000Z",
      "2026-11-21T08:00:00.000Z",
      "2026-11-21T08:30:00.000Z",
    ]);
  });

  it("keeps touching blocks: a slot ending when busy starts is still free", () => {
    const slots = generateDaySlots({
      ...base,
      date: "2026-11-21",
      busy: [
        {
          start: new Date("2026-11-21T07:30:00Z"),
          end: new Date("2026-11-21T09:00:00Z"),
        },
      ],
    });
    expect(iso(slots)).toEqual(["2026-11-21T07:00:00.000Z"]);
  });

  it("separates slots by the buffer", () => {
    const slots = generateDaySlots({
      ...base,
      date: "2026-11-21",
      service: { ...service, bufferAfterMinutes: 10 },
    });
    expect(iso(slots)).toEqual([
      "2026-11-21T07:00:00.000Z",
      "2026-11-21T07:40:00.000Z",
      "2026-11-21T08:20:00.000Z",
    ]);
  });

  it("drops slots inside the notice window", () => {
    const slots = generateDaySlots({
      ...base,
      date: "2026-11-21",
      noticeMinutes: 30,
      now: new Date("2026-11-21T06:45:00Z"),
    });
    expect(iso(slots)).toEqual([
      "2026-11-21T07:30:00.000Z",
      "2026-11-21T08:00:00.000Z",
      "2026-11-21T08:30:00.000Z",
    ]);
  });

  it("returns nothing for a day with no windows", () => {
    expect(generateDaySlots({ ...base, date: "2026-11-21", windows: [] })).toEqual([]);
  });

  it("returns nothing for a date that is already over", () => {
    const slots = generateDaySlots({
      ...base,
      date: "2026-11-20",
      now: new Date("2026-11-21T06:00:00Z"),
    });
    expect(slots).toEqual([]);
  });
});
