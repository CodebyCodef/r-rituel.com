import { weekdayOf } from "@/lib/calendar-date";
import type { Service, TimeWindow } from "@/lib/slots";

/**
 * Business configuration. Deliberately a TypeScript module rather than a database
 * row: at one advisor, changing opening hours should be a reviewed deploy, not a
 * silent edit at 23:00 the night before.
 */

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export type ConfigService = Service & {
  /** One sentence, shown on the booking form and on a phone. */
  description?: string;
  /** A single short line for the compact desktop service grid. */
  teaser?: string;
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
      teaser: "Tanışma ve odağı belirleme.",
      description: "Tanışma ve ihtiyacı netleştirme. Nereye odaklanacağımızı birlikte belirleriz. 30 dakika.",
      durationMinutes: 30,
      bufferAfterMinutes: 10,
    },
    {
      id: "psikoloji-60",
      name: "Psikoloji",
      teaser: "Düşünce ve duygular üzerine çalışma.",
      description: "Zihinsel denge, duygusal farkındalık ve davranış örüntüleri üzerine birebir görüşme.",
      durationMinutes: 60,
      bufferAfterMinutes: 15,
    },
    {
      id: "yazilim-60",
      name: "Yazılım",
      teaser: "Kod, mimari ve kariyer.",
      description: "Kod, mimari, kariyer ya da öğrenme yolu. Teknik veya kavramsal — ikisi de olur.",
      durationMinutes: 60,
      bufferAfterMinutes: 15,
    },
    {
      id: "spor-45",
      name: "Spor",
      teaser: "Hareket, antrenman, motivasyon.",
      description: "Hareket alışkanlığı, antrenman planı veya motivasyon. Başlangıç veya devam.",
      durationMinutes: 45,
      bufferAfterMinutes: 15,
    },
    {
      id: "gunluk-yasam-60",
      name: "Günlük yaşam",
      teaser: "Zaman, alışkanlık, rutin.",
      description: "Zaman yönetimi, önceliklendirme, alışkanlıklar ve günlük rutinin tasarımı.",
      durationMinutes: 60,
      bufferAfterMinutes: 15,
    },
    {
      id: "proje-fikirleri-60",
      name: "Proje fikirleri",
      teaser: "Fikri netleştirmek, ilk adımı çıkarmak.",
      description: "Aklındaki fikri netleştirmek, kapsamı daraltmak ve ilk adımları çıkarmak için.",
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
