import { businessConfig } from "@/config/booking";
import type { BookingDeps } from "@/lib/booking";
import { createGoogleCalendar } from "@/lib/google/calendar";
import { createSheetsLedger } from "@/lib/google/sheets";
import { createAccessTokenProvider } from "@/lib/google/token";
import { createBookingId, createCancelToken } from "@/lib/ids";
import { resolveSiteUrl } from "@/lib/site-url";
import { alertOnGoogleError } from "./alerting";

/**
 * Production wiring. Nothing above this file knows about `process.env`.
 *
 * Built per request on purpose: a missing credential must fail the request it
 * breaks, with a sentence an operator can act on, not crash the build.
 */

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name} (see .env.example).`);
  return value;
}

export function createBookingDeps(overrides: Partial<BookingDeps> = {}): BookingDeps {
  const getAccessToken = createAccessTokenProvider({
    clientId: requireEnv("GOOGLE_CLIENT_ID"),
    clientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
    refreshToken: requireEnv("GOOGLE_REFRESH_TOKEN"),
    fetch,
  });

  return {
    calendar: createGoogleCalendar({
      calendarId: process.env.GOOGLE_CALENDAR_ID?.trim() || "primary",
      getAccessToken,
      fetch,
    }),
    ledger: createSheetsLedger({
      spreadsheetId: requireEnv("GOOGLE_SHEET_ID"),
      tab: process.env.GOOGLE_SHEET_TAB?.trim() || "Appointments",
      getAccessToken,
      fetch,
    }),
    config: businessConfig,
    now: () => new Date(),
    newId: createBookingId,
    newToken: createCancelToken,
    siteUrl: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
    onUpstreamError: (error) => alertOnGoogleError("booking", error),
    ...overrides,
  };
}

/** True when the site has enough configuration to talk to Google at all. */
export function isGoogleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REFRESH_TOKEN &&
      process.env.GOOGLE_SHEET_ID,
  );
}
