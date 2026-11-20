# Spec: Delete appointment row from Google Sheets on cancellation

- **Date:** 2026-11-20
- **Status:** Approved by owner ("iptal edilen randevular sheets üzerinden silinsin")
- **Related:** `docs/specs/2026-11-19-booking-design.md`, ADR-0003

## Context & Intent

Previously, when an appointment was cancelled, the calendar event was deleted from Google Calendar, but in Google Sheets the row's `status` column was changed to `cancelled`.
The owner requested that cancelled appointments be completely deleted from Google Sheets so the sheet only contains active/relevant appointments.

## Requirements

1. `LedgerGateway` interface receives a `deleteRow(id: string): Promise<void>` method.
2. `cancelBooking` in `src/lib/booking.ts`:
   - Deletes event in Google Calendar (`calendar.deleteEvent`).
   - Deletes the row in Google Sheets (`ledger.deleteRow`).
3. `reconcile` in `src/lib/reconcile.ts`:
   - If an event is missing from Google Calendar, deletes the row in Google Sheets via `ledger.deleteRow(row.id)`.
4. `createSheetsLedger` in `src/lib/google/sheets.ts`:
   - Implements `deleteRow(id: string)` using Google Sheets API `batchUpdate` with `deleteDimension` on `ROWS`.
5. `FakeLedger` in `src/lib/testing/fakes.ts`:
   - Implements `deleteRow(id: string)` to remove the row from in-memory store.
