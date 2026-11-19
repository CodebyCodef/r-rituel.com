import type { Interval } from "@/lib/slots";
import { asArray, asObject, asString, authHeaders, readResponse } from "./http";
import type { CalendarGateway, NewCalendarEvent } from "./types";

const DEFAULT_BASE = "https://www.googleapis.com/calendar/v3";

export type GoogleCalendarDeps = {
  calendarId: string;
  getAccessToken: () => Promise<string>;
  fetch: typeof fetch;
  baseUrl?: string;
};

/**
 * Google Calendar over plain REST.
 *
 * `sendUpdates=all` on both writes is the whole confirmation mechanism: Google
 * emails the customer the invitation, and emails them again on cancellation.
 * There is no separate mail provider.
 */
export function createGoogleCalendar(deps: GoogleCalendarDeps): CalendarGateway {
  const base = deps.baseUrl ?? DEFAULT_BASE;
  const calendarPath = `${base}/calendars/${encodeURIComponent(deps.calendarId)}`;

  return {
    async listBusy({ start, end }): Promise<Interval[]> {
      const response = await deps.fetch(`${base}/freeBusy`, {
        method: "POST",
        headers: authHeaders(await deps.getAccessToken()),
        body: JSON.stringify({
          timeMin: start.toISOString(),
          timeMax: end.toISOString(),
          items: [{ id: deps.calendarId }],
        }),
      });
      const body = asObject(await readResponse(response, "Calendar freeBusy"));
      const calendar = asObject(asObject(body?.calendars)?.[deps.calendarId]);

      return asArray(calendar?.busy).flatMap((entry): Interval[] => {
        const block = asObject(entry);
        const from = asString(block?.start);
        const to = asString(block?.end);
        if (!from || !to) return [];
        const interval = { start: new Date(from), end: new Date(to) };
        if (Number.isNaN(interval.start.getTime()) || Number.isNaN(interval.end.getTime())) {
          return [];
        }
        return [interval];
      });
    },

    async createEvent(input: NewCalendarEvent): Promise<{ id: string }> {
      const response = await deps.fetch(`${calendarPath}/events?sendUpdates=all`, {
        method: "POST",
        headers: authHeaders(await deps.getAccessToken()),
        body: JSON.stringify({
          summary: input.summary,
          description: input.description,
          start: { dateTime: input.start.toISOString(), timeZone: input.timezone },
          end: { dateTime: input.end.toISOString(), timeZone: input.timezone },
          attendees: [{ email: input.attendee.email, displayName: input.attendee.name }],
          reminders: { useDefault: true },
        }),
      });
      const body = asObject(await readResponse(response, "Calendar events.insert"));
      const id = asString(body?.id);
      if (!id) throw new Error("Calendar events.insert returned no event id");
      return { id };
    },

    async deleteEvent(eventId: string): Promise<void> {
      const response = await deps.fetch(
        `${calendarPath}/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
        { method: "DELETE", headers: authHeaders(await deps.getAccessToken()) },
      );
      // 404/410 mean the advisor already removed it, which is the desired end state.
      if (response.status === 404 || response.status === 410) return;
      await readResponse(response, "Calendar events.delete");
    },
  };
}
