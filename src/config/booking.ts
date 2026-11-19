import { weekdayOf } from "@/lib/calendar-date";
import type { Service, TimeWindow } from "@/lib/slots";

/**
 * Business configuration. Deliberately a TypeScript module rather than a database
 * row: at one advisor, changing opening hours should be a reviewed deploy, not a
 * silent edit at 23:00 the night before.
 */

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export type ConfigService = Service & {
  /** One sentence, shown on the landing page and the booking form. */
  description?: string;
};

export type BusinessConfig = {
  /** IANA zone the advisor works in. Slots are rendered in this zone. */
  timezone: string;
  /** Minimum lead time before a slot can be booked, in minutes. */
  noticeMinutes: number;
  /** How far ahead the availability API will look, in days. */
  horizonDays: number;
  services: ConfigService[];
  hoursByWeekday: Partial<Record<Weekday, TimeWindow[]>>;
};

const officeHours = [{ start: "10:00", end: "18:00" }];

export const businessConfig: BusinessConfig = {
  timezone: process.env.BOOKING_TIMEZONE?.trim() || "Europe/Istanbul",
  noticeMinutes: 120,
  horizonDays: 30,
  services: [
    {
      id: "intro-30",
      name: "İlk görüşme",
      description: "Tanışma ve ihtiyacı netleştirme. 30 dakika, ücretsiz.",
      durationMinutes: 30,
      bufferAfterMinutes: 10,
    },
    {
      id: "session-60",
      name: "Birebir seans",
      description: "Tek bir konuya odaklanan derinlemesine görüşme. 60 dakika.",
      durationMinutes: 60,
      bufferAfterMinutes: 15,
    },
  ],
  hoursByWeekday: {
    1: officeHours,
    2: officeHours,
    3: officeHours,
    4: officeHours,
    5: officeHours,
    6: [{ start: "10:00", end: "14:00" }],
  },
};

export function findService(config: BusinessConfig, id: string): ConfigService | null {
  return config.services.find((service) => service.id === id) ?? null;
}

/**
 * Opening windows for a calendar date. Closed days simply have no entry.
 * The cast is the one place where a weekday number meets the weekday union.
 */
export function windowsFor(config: BusinessConfig, date: string): TimeWindow[] {
  return config.hoursByWeekday[weekdayOf(date) as Weekday] ?? [];
}
