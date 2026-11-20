import { findService, windowsFor, type BusinessConfig, type ConfigService } from "@/config/booking";
import { addDays, eachDate, parseCalendarDate } from "./calendar-date";
import type { AppointmentRow, CalendarGateway, LedgerGateway } from "./google/types";
import { calendarDateInZone, generateDaySlots, startOfDayInstant, type Interval } from "./slots";

/**
 * The booking domain.
 *
 * Every function here takes its collaborators and its clock as arguments, so the
 * whole service runs in a test with no network, no env, and no `Date.now()`.
 * Expected failures are values (`Result`), not exceptions, because each one maps
 * to a specific HTTP status and a specific sentence for the customer.
 */

export type BookingDeps = {
  calendar: CalendarGateway;
  ledger: LedgerGateway;
  config: BusinessConfig;
  now: () => Date;
  newId: () => string;
  newToken: () => string;
  /** Origin used to build the customer's manage link, e.g. https://rrituel.com */
  siteUrl: string;
  /** Optional operator hook for upstream failures; production wires an alert. */
  onUpstreamError?: (error: unknown) => void;
};

export type FieldIssue = "required" | "invalid" | "too_short" | "too_long";

export type BookingFailure =
  | { code: "invalid_input"; fields: Record<string, FieldIssue> }
  | {
      code:
        | "unknown_service"
        | "slot_not_available"
        | "slot_in_past"
        | "not_found"
        | "unauthorised"
        | "already_cancelled"
        | "upstream_error";
      message: string;
    };

export type Result<T> = { ok: true; value: T } | { ok: false; error: BookingFailure };

const fail = (code: Extract<BookingFailure, { message: string }>["code"], message: string) =>
  ({ ok: false, error: { code, message } }) as const;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Map an upstream failure, giving the server a chance to alert an operator. */
function upstreamError(deps: BookingDeps, error: unknown) {
  deps.onUpstreamError?.(error);
  return fail("upstream_error", messageOf(error));
}

const MAX_TOPIC_LENGTH = 1000;
const MAX_PHONE_LENGTH = 40;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CreateBookingInput = {
  serviceId: string;
  /** ISO instant the customer chose, e.g. "2026-11-21T07:30:00.000Z". */
  startsAt: string;
  /** Zone the customer saw the slot in. Defaults to the business zone. */
  timezone?: string;
  name: string;
  email: string;
  phone?: string;
  topic?: string;
  idempotencyKey?: string;
};

export type BookedAppointment = {
  booking: AppointmentRow;
  manageUrl: string;
  /** False when an earlier identical request already produced this booking. */
  created: boolean;
};

export function manageUrlFor(siteUrl: string, id: string, token: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  return `${origin}/booking/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`;
}

function validateInput(input: CreateBookingInput): Record<string, FieldIssue> {
  const issues: Record<string, FieldIssue> = {};

  const name = input.name?.trim() ?? "";
  if (!name) issues.name = "required";
  else if (name.length < 2) issues.name = "too_short";
  else if (name.length > 100) issues.name = "too_long";

  const email = input.email?.trim() ?? "";
  if (!email) issues.email = "required";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) issues.email = "invalid";

  const phone = input.phone?.trim() ?? "";
  if (phone.length > MAX_PHONE_LENGTH) issues.phone = "too_long";

  const topic = input.topic?.trim() ?? "";
  if (topic.length > MAX_TOPIC_LENGTH) issues.topic = "too_long";

  if (!input.serviceId?.trim()) issues.serviceId = "required";

  const startsAt = input.startsAt ? new Date(input.startsAt) : null;
  if (!startsAt || Number.isNaN(startsAt.getTime())) issues.startsAt = "invalid";

  return issues;
}

/** Candidate slots for one day, with the calendar's busy blocks applied. */
async function slotsForDate(
  deps: BookingDeps,
  service: ConfigService,
  date: string,
  now: Date,
): Promise<Interval[]> {
  const { timezone } = deps.config;
  const windows = windowsFor(deps.config, date);
  if (windows.length === 0) return [];

  const busy = await deps.calendar.listBusy({
    start: startOfDayInstant(date, timezone),
    end: startOfDayInstant(addDays(date, 1), timezone),
  });

  return generateDaySlots({
    date,
    zone: timezone,
    service,
    windows,
    busy,
    now,
    noticeMinutes: deps.config.noticeMinutes,
  });
}

function describeEvent(service: ConfigService, input: CreateBookingInput, manageUrl: string): string {
  const details = [
    `Hizmet: ${service.name} (${service.durationMinutes} dk)`,
    input.topic?.trim() ? `Konu: ${input.topic.trim()}` : null,
    input.phone?.trim() ? `Telefon: ${input.phone.trim()}` : null,
  ].filter((line): line is string => line !== null);

  return [...details, "", `Randevuyu yönet: ${manageUrl}`].join("\n");
}

/**
 * Book a slot.
 *
 * Order matters and is the invariant from ADR-0003: check availability, create
 * the calendar event, then append the ledger row. If the append fails the event
 * is removed, so a customer never receives an invitation for an appointment the
 * advisor cannot see in the sheet.
 */
export async function createBooking(
  deps: BookingDeps,
  input: CreateBookingInput,
): Promise<Result<BookedAppointment>> {
  const issues = validateInput(input);
  if (Object.keys(issues).length > 0) return { ok: false, error: { code: "invalid_input", fields: issues } };

  const service = findService(deps.config, input.serviceId);
  if (!service) return fail("unknown_service", `Unknown service: ${input.serviceId}`);

  const startsAt = new Date(input.startsAt);
  const now = deps.now();
  if (startsAt.getTime() <= now.getTime()) {
    return fail("slot_in_past", "That time has already passed.");
  }

  const idempotencyKey = input.idempotencyKey?.trim() ?? "";
  if (idempotencyKey) {
    const existing = await deps.ledger.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      return {
        ok: true,
        value: {
          booking: existing,
          manageUrl: manageUrlFor(deps.siteUrl, existing.id, existing.cancelToken),
          created: false,
        },
      };
    }
  }

  const date = calendarDateInZone(startsAt, deps.config.timezone);
  let slots: Interval[];
  try {
    slots = await slotsForDate(deps, service, date, now);
  } catch (error) {
    return upstreamError(deps, error);
  }

  const slot = slots.find((candidate) => candidate.start.getTime() === startsAt.getTime());
  if (!slot) return fail("slot_not_available", "That slot is no longer available.");

  const id = deps.newId();
  const token = deps.newToken();
  const manageUrl = manageUrlFor(deps.siteUrl, id, token);

  let event: { id: string };
  try {
    event = await deps.calendar.createEvent({
      summary: `R-Rituel — ${service.name} — ${input.name.trim()}`,
      description: describeEvent(service, input, manageUrl),
      start: slot.start,
      end: slot.end,
      timezone: deps.config.timezone,
      attendee: { email: input.email.trim(), name: input.name.trim() },
    });
  } catch (error) {
    return upstreamError(deps, error);
  }

  const row: AppointmentRow = {
    id,
    createdAt: now.toISOString(),
    status: "confirmed",
    service: service.id,
    startsAt: slot.start.toISOString(),
    endsAt: slot.end.toISOString(),
    timezone: deps.config.timezone,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() ?? "",
    topic: input.topic?.trim() ?? "",
    calendarEventId: event.id,
    cancelToken: token,
    notes: "",
    idempotencyKey,
  };

  try {
    await deps.ledger.append(row);
  } catch (error) {
    // Compensation, not cleanup: the event must not outlive a missing record.
    await deps.calendar.deleteEvent(event.id).catch(() => undefined);
    return upstreamError(deps, error);
  }

  return { ok: true, value: { booking: row, manageUrl, created: true } };
}

export type AvailabilityQuery = { serviceId: string; from: string; days: number };

export type Availability = {
  timezone: string;
  days: Array<{ date: string; slots: Array<{ start: string; end: string }> }>;
};

/** Bookable slots, day by day, for up to `horizonDays`. One freebusy call. */
export async function getAvailability(
  deps: BookingDeps,
  query: AvailabilityQuery,
): Promise<Result<Availability>> {
  const service = findService(deps.config, query.serviceId);
  if (!service) return fail("unknown_service", `Unknown service: ${query.serviceId}`);
  if (!parseCalendarDate(query.from)) {
    return { ok: false, error: { code: "invalid_input", fields: { from: "invalid" } } };
  }

  const limit = deps.config.horizonDays;
  const days = Math.min(Math.max(Math.trunc(query.days) || 1, 1), limit);
  const dates = eachDate(query.from, days);
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (!first || !last) return { ok: true, value: { timezone: deps.config.timezone, days: [] } };

  const { timezone } = deps.config;
  const now = deps.now();

  let busy: Interval[];
  try {
    busy = await deps.calendar.listBusy({
      start: startOfDayInstant(first, timezone),
      end: startOfDayInstant(addDays(last, 1), timezone),
    });
  } catch (error) {
    // Never guess at availability: a blind list can only produce a double booking.
    return upstreamError(deps, error);
  }

  const available = dates
    .map((date) => ({
      date,
      slots: generateDaySlots({
        date,
        zone: timezone,
        service,
        windows: windowsFor(deps.config, date),
        busy,
        now,
        noticeMinutes: deps.config.noticeMinutes,
      }),
    }))
    .filter((day) => day.slots.length > 0)
    .map((day) => ({
      date: day.date,
      slots: day.slots.map((slot) => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
      })),
    }));

  return { ok: true, value: { timezone, days: available } };
}

/**
 * Read one appointment by id + token. The token is a capability, so a wrong
 * token and an unknown id deliberately answer the same way: nothing to see.
 */
export async function getBooking(
  deps: BookingDeps,
  query: { id: string; token: string },
): Promise<Result<AppointmentRow>> {
  const row = await deps.ledger.findById(query.id);
  if (!row) return fail("not_found", "No such appointment.");
  if (!query.token || row.cancelToken !== query.token) {
    return fail("unauthorised", "This link is not valid.");
  }
  return { ok: true, value: row };
}

/** Cancel an appointment: remove the event, then mark the row. */
export async function cancelBooking(
  deps: BookingDeps,
  query: { id: string; token: string },
): Promise<Result<AppointmentRow>> {
  const found = await getBooking(deps, query);
  if (!found.ok) return found;

  const row = found.value;
  if (row.status === "cancelled") return fail("already_cancelled", "This appointment is already cancelled.");

  try {
    if (row.calendarEventId) await deps.calendar.deleteEvent(row.calendarEventId);
  } catch (error) {
    return upstreamError(deps, error);
  }

  try {
    await deps.ledger.updateStatus(row.id, "cancelled");
  } catch (error) {
    return upstreamError(deps, error);
  }

  return { ok: true, value: { ...row, status: "cancelled" } };
}
