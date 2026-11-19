import { describe, expect, it } from "vitest";
import { addDays, eachDate, formatCalendarDate, parseCalendarDate, weekdayOf } from "./calendar-date";

describe("parseCalendarDate", () => {
  it("parses a well formed date", () => {
    expect(parseCalendarDate("2026-11-21")).toEqual({ year: 2026, month: 11, day: 21 });
  });

  it("rejects junk", () => {
    expect(parseCalendarDate("2026-1-1")).toBeNull();
    expect(parseCalendarDate("21.11.2026")).toBeNull();
    expect(parseCalendarDate("")).toBeNull();
  });
});

describe("formatCalendarDate", () => {
  it("round trips", () => {
    expect(formatCalendarDate({ year: 2026, month: 3, day: 9 })).toBe("2026-03-09");
  });
});

describe("addDays", () => {
  it("crosses a month boundary", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  });

  it("goes backwards across a year", () => {
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("survives a DST day without drifting", () => {
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
  });
});

describe("weekdayOf", () => {
  it("is 0 for Sunday and 6 for Saturday", () => {
    expect(weekdayOf("2026-11-21")).toBe(6);
    expect(weekdayOf("2026-11-22")).toBe(0);
  });
});

describe("eachDate", () => {
  it("lists inclusive days", () => {
    expect(eachDate("2026-11-20", 3)).toEqual(["2026-11-20", "2026-11-21", "2026-11-22"]);
  });

  it("returns nothing for a non-positive span", () => {
    expect(eachDate("2026-11-20", 0)).toEqual([]);
  });
});
