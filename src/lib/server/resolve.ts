import type { BookingDeps } from "@/lib/booking";
import { createBookingDeps, isGoogleConfigured } from "./deps";
import { createDemoBookingDeps, isDemoMode } from "./demo";

/**
 * Which booking backend this request gets. One place answers it, so the
 * availability route, the booking route and the manage page can never disagree
 * about whether they are talking to Google or to the demo.
 */

export type BookingMode = "google" | "demo" | "unconfigured";

export function bookingMode(): BookingMode {
  // Real credentials win: a configured site is never silently in demo mode.
  if (isGoogleConfigured()) return "google";
  return isDemoMode() ? "demo" : "unconfigured";
}

export function resolveBookingDeps(): BookingDeps {
  return bookingMode() === "demo" ? createDemoBookingDeps() : createBookingDeps();
}

/** True when the request is being answered by the in-memory demo. */
export function isDemoRequest(): boolean {
  return bookingMode() === "demo";
}
