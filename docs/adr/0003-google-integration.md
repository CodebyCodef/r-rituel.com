# ADR-0003 — Google integration: Calendar for time, Sheets for the record

- **Status:** Accepted
- **Date:** 2026-11-19
- **Deciders:** project owner
- **Related:** ADR-0002, `docs/specs/2026-11-19-booking-design.md`

## Context

The owner wants two things from Google: appointments tracked in Google Calendar,
and a record they can read and act on. They also want to avoid operating a
database for a single-advisor practice.

## Decision

**Google Calendar is the authority for time. Google Sheets is the authority for
the record. The site owns neither copy.**

- Availability is a live `freebusy.query` per request; nothing is cached beyond
  the response.
- Booking creates the event first, then appends the row. If the append fails,
  the event is removed so the two stores cannot silently diverge.
- A reconciliation job (Vercel cron, every 15 min) compares recent rows with
  their events and marks rows `moved` / `cancelled` when the advisor edits the
  calendar directly.

**Auth: user OAuth with a stored refresh token, not a service account.**
Service accounts cannot invite attendees without domain-wide delegation, which
a consumer Gmail account cannot grant. Since the customer must receive the
invitation, the advisor authorises once via `scripts/google-auth.mjs` and the
refresh token is stored as a server-side environment variable.

## Consequences

**Positive**

- No database to run, back up, or migrate; the advisor's own tools stay the
  system of record.
- Cancelling from the calendar is a first-class case, not a corruption.
- The Sheet is readable and editable by a human with no tooling.

**Negative / accepted**

- Sheets has no transactions. The residual risk is a double booking inside the
  bare race window between the availability re-check and `events.insert` —
  milliseconds, for a single advisor. Accepted for v1; the fix if it ever
  happens is a per-slot lock row, not a new database.
- Sheets API quotas (300 requests/min/project) bound throughput. Irrelevant at
  this volume; documented so nobody is surprised.
- The refresh token can be revoked by the user, password change, or 6 months of
  disuse in testing mode. `401` from Google must surface as an operator alert,
  not a customer-facing "booked" state.
- OAuth consent screen in "testing" mode expires refresh tokens after 7 days.
  Publish the app (or add the advisor as a test user and re-auth) before launch.

## Alternatives

| Alternative | Why not |
| --- | --- |
| Service account + shared calendar | Cannot invite attendees on a consumer account; no confirmation email |
| Postgres/SQLite + Sheets export | Extra infrastructure and a second source of truth to reconcile |
| Google Appointment Schedules | Loss of booking UI and intake fields; contradicts the design goals |
| Airtable/Notion as the ledger | Same shape of risk, but outside the "use Google tools" requirement |

## Follow-ups

- [ ] Publish the OAuth consent screen before launch (7-day token expiry).
- [ ] Add the reconciliation cron and alerting on Google `401/403`.
- [ ] Revisit hashing `cancel_token` at rest if the Sheet is ever shared.
