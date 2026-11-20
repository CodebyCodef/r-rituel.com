import type { Interval } from "@/lib/slots";

/**
 * Gateway contracts for the two Google stores.
 *
 * Everything the booking service needs is expressed here, so the domain never
 * touches `fetch`, a URL, or an access token, and tests can substitute an
 * in-memory fake without mocking a module graph.
 */

export type AppointmentStatus = "confirmed" | "cancelled" | "moved";

/** One row of the appointments ledger. Instants are UTC ISO strings. */
export type AppointmentRow = {
  id: string;
  createdAt: string;
  status: AppointmentStatus;
  service: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  calendarEventId: string;
  cancelToken: string;
  notes: string;
  idempotencyKey: string;
};

/** The times that matter to reconciliation, normalised to UTC ISO strings. */
export type CalendarEventSnapshot = { start: string; end: string };

export type NewCalendarEvent = {
  summary: string;
  description: string;
  start: Date;
  end: Date;
  /** IANA zone the event was described in; Google renders per attendee. */
  timezone: string;
  attendee: { email: string; name: string };
};

export interface CalendarGateway {
  /** Blocks the calendar is already busy for, within `range`. */
  listBusy(range: { start: Date; end: Date }): Promise<Interval[]>;
  /** The event's current times, or null when it has been deleted. */
  getEvent(eventId: string): Promise<CalendarEventSnapshot | null>;
  createEvent(input: NewCalendarEvent): Promise<{ id: string }>;
  /** Idempotent: already-deleted events are not an error. */
  deleteEvent(eventId: string): Promise<void>;
}

export interface LedgerGateway {
  append(row: AppointmentRow): Promise<void>;
  findById(id: string): Promise<AppointmentRow | null>;
  findByIdempotencyKey(key: string): Promise<AppointmentRow | null>;
  /** Confirmed rows starting at or after `since`, for reconciliation. */
  listConfirmed(since: Date): Promise<AppointmentRow[]>;
  updateStatus(id: string, status: AppointmentStatus): Promise<void>;
  deleteRow(id: string): Promise<void>;
  /** Writes the header row if the sheet tab is empty. */
  ensureHeader(): Promise<void>;
}

/** Any non-2xx from Google, carrying enough context to alert an operator. */
export class GoogleApiError extends Error {
  readonly status: number;
  /** Google's machine-readable code, e.g. `invalid_grant` on the OAuth endpoint. */
  readonly reason: string | null;

  constructor(message: string, status: number, reason: string | null = null) {
    super(message);
    this.name = "GoogleApiError";
    this.status = status;
    this.reason = reason;
  }

  /** The refresh token or client credentials are no longer usable; re-auth. */
  get isAuthFailure(): boolean {
    if (this.status === 401 || this.status === 403) return true;
    // The OAuth token endpoint answers 400 invalid_grant when a refresh token
    // expires, is revoked, or the consent app is still in testing mode.
    return (
      this.status === 400 &&
      (this.reason === "invalid_grant" || this.reason === "invalid_client")
    );
  }
}
