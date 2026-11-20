# 2026-11-20 — Google Calendar and Sheets integration

**Focus:** Complete the live Google integration (OAuth consent, tokens, Calendar and Sheets connection).
**Branch:** `main` · **Commit range:** `none` (local configuration)

## Restored context

- System was bootstrapped with 85 unit tests and full booking architecture, but Google credentials were not yet connected in `.env.local`.

## What changed

- `.env.local` — created with user's Google OAuth Client ID, Secret, Sheet ID, and acquired refresh token.
- Google Sheets `Appointments` tab — initialized headers via API (`id`, `created_at`, `status`, etc.).
- Verified Google Calendar `freebusy` query and token refresh flow.
- Added `deleteRow` to `LedgerGateway`, `createSheetsLedger`, and `FakeLedger`.
- Updated `cancelBooking` and `reconcile` to physically delete rows from Google Sheets upon appointment cancellation via `deleteDimension`.

## Decisions

- Retained user OAuth 2.0 flow per ADR-0003 instead of Service Account to support direct Google Calendar invitation emails.
- Updated cancellation behavior at owner's request: cancelled appointments are completely deleted from Google Sheets rather than marked with status `cancelled`.

## Evidence

```
$ vitest run
Test Files  11 passed (11)
     Tests  87 passed (87)

$ npm run typecheck
Clean (0 errors).
```

## Open questions / risks

- OAuth app is in "Testing" mode on Google Cloud Console. Refresh tokens expire in 7 days unless the app is published to production status before public launch.

## Next actions

1. Run `npm run dev` and perform an end-to-end appointment test from `/randevu`.
2. Verify appointment appears in Google Calendar and appends a row to the Google Sheet.
