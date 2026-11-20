import { GoogleApiError, type CalendarGateway, type LedgerGateway } from "./google/types";

/**
 * Compare the Sheet's recent confirmed rows with Calendar, which is the
 * authority for time (ADR-0003). Status only is written: when the advisor
 * moved an event, the Sheet says `moved` and the new time stays in Calendar.
 */

export const RECONCILE_LOOKBACK_HOURS = 24;

export type ReconcileDeps = {
  calendar: CalendarGateway;
  ledger: LedgerGateway;
  now: () => Date;
  lookbackHours?: number;
};

export type ReconcileResult = {
  /** Rows that could be compared with an event; rows without an id are skipped. */
  scanned: number;
  cancelled: number;
  moved: number;
  /** Per-row failures that did not stop the batch. */
  errors: number;
};

export async function reconcile(deps: ReconcileDeps): Promise<ReconcileResult> {
  const result: ReconcileResult = { scanned: 0, cancelled: 0, moved: 0, errors: 0 };
  const hours = deps.lookbackHours ?? RECONCILE_LOOKBACK_HOURS;
  const since = new Date(deps.now().getTime() - hours * 60 * 60 * 1000);

  for (const row of await deps.ledger.listConfirmed(since)) {
    if (!row.calendarEventId) continue;
    result.scanned += 1;

    try {
      const event = await deps.calendar.getEvent(row.calendarEventId);
      if (!event) {
        await deps.ledger.updateStatus(row.id, "cancelled");
        result.cancelled += 1;
      } else if (event.start !== row.startsAt) {
        await deps.ledger.updateStatus(row.id, "moved");
        result.moved += 1;
      }
    } catch (error) {
      // A dead refresh token affects every row. Never swallow it: the caller
      // must alert an operator instead of reporting a clean reconciliation.
      if (error instanceof GoogleApiError && error.isAuthFailure) throw error;
      result.errors += 1;
    }
  }

  return result;
}
