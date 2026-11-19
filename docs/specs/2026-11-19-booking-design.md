# R-Rituel — booking site design

- **Date:** 2026-11-19
- **Status:** Approved by owner in conversation ("start a site"); corrections welcome
- **Related:** ADR-0002 (stack, accepted), ADR-0003 (Google integration)

## Intent

**Rituel** is a two-letter monogram and a ritual: an advisor receives people for
sessions. The site has one job — let a customer see what a session is, pick a
time that is genuinely free, and leave a record the advisor can act on.

**Why now:** appointments currently live in a calendar and in the advisor's
head. The advisor needs a written record of who is coming, for what, and what
happened, without adopting a booking SaaS.

## Goals

1. A visitor can book a session in under 60 seconds on a phone.
2. The advisor's Google Calendar shows the appointment, with the customer invited.
3. Every booking leaves a row in a Google Sheet the advisor can read and edit.
4. No double-booking, and no booking in the past.
5. The site looks like the brand, not like a template.

## Non-goals (v1)

- Payments. Sessions are booked, not paid online.
- Customer accounts or login.
- Multi-advisor, multi-location, staff rotas.
- SMS. Google Calendar's own invitation email is the confirmation.

## Anti-goals (v1 fails if…)

- The advisor has to reconcile the calendar and a spreadsheet by hand.
- A customer's slot silently disappears or appears twice.
- The site works only when the advisor's laptop is on.
- Time zone or DST makes a 10:00 session show at 09:00 or 11:00.

## Approaches considered

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| **A. Google Calendar only** | Zero infra, but no customer record, no intake answers, reschedule is manual | Rejected: the owner explicitly needs a record |
| **B. Site + Calendar + Sheets** ← chosen | Calendar is the authority for *time*, Sheets is the authority for *the record*. No database to operate, and the advisor's tools stay Google | Chosen |
| **C. Google Appointment Schedules embedded** | Fastest, but the booking UI is Google's and the design skills can't touch it | Rejected |

**Division of truth (the rule that prevents 90% of sync bugs):**

- **Time:** Google Calendar. A slot is free iff `freebusy` says no event
  overlaps it. The site never caches availability longer than one request.
- **Record:** Google Sheet. The row is written after the event exists; if the
  sheet write fails, the event is deleted and the customer sees an error, so
  the two cannot drift silently.
- **Editing:** if the advisor moves or deletes an event in Calendar, a
  reconciliation pass marks the row `moved`/`cancelled` instead of fighting it.

## Stack

Next.js 15 (App Router) + TypeScript, deployed on Vercel. Plain CSS with design
tokens — no Tailwind, so the design skill's token system is the only styling
authority. Google APIs called over REST with `fetch` (no `googleapis` package);
one dependency less, and the adapter is trivial to fake in tests.

Turkish-first copy (`tr-TR`), `Europe/Istanbul` (UTC+3, no DST). Copy lives in
one dictionary so an English toggle is additive later.

## Data model

**Google Sheet `Appointments`** — one header row, one row per booking:

| Column | Example | Notes |
| --- | --- | --- |
| `id` | `bkg_01HQ…` | ULID-ish, URL-safe |
| `created_at` | `2026-11-19T11:02:00Z` | UTC |
| `status` | `confirmed` / `cancelled` / `moved` | `moved` set by reconciliation |
| `service` | `intro-30` | Config slug |
| `starts_at` | `2026-11-21T08:00:00Z` | UTC instant |
| `ends_at` | `2026-11-21T08:30:00Z` | UTC instant |
| `timezone` | `Europe/Istanbul` | Zone the customer saw |
| `name`, `email`, `phone` | | Customer |
| `topic` | free text | Intake answer, ≤ 1000 chars |
| `calendar_event_id` | `abc123` | For update/cancel |
| `cancel_token` | 32 hex chars | Hashed at rest is a v2 item |
| `notes` | | Advisor only |

**Config, not database:** services, working hours and buffers live in
`src/config/booking.ts`. Changing them is a deploy, which is correct at this
size.

## Flows

**Availability.** `GET /api/availability?service=intro-30&from=YYYY-MM-DD&days=14`
→ generate candidate slots from working hours in the business zone → drop
slots in the past and inside the notice window → drop slots that overlap a
`freebusy` busy block → return instants + the zone they were rendered in.

**Book.** `POST /api/bookings` → validate → re-check availability for that
exact slot → create the Calendar event with the customer as attendee
(`sendUpdates=all`) → append the Sheet row → return `{ id, manageUrl }`.
Re-checking at write time is what makes the race window milliseconds instead of
minutes.

**Manage.** `/booking/<id>?token=…` shows the appointment and offers cancel.
Cancel → `events.delete(sendUpdates=all)` → update the row to `cancelled`.

## Constraints and invariants

- All instants stored and compared in UTC; wall-clock rendering only at the edge.
- Slot generation is pure and unit-tested, including a DST-transition zone.
- Booking is idempotent per request id: a retried POST with the same
  `Idempotency-Key` header returns the existing booking.
- Only one person books at a time in practice; the residual double-booking
  window is documented in ADR-0003 rather than solved with a lock service.
- Customer PII is limited to what the advisor needs to run a session.

## Left to the builder

- Actual session names, prices (display only), durations, and working hours.
- Advisor bio, photo, and the answer to "what is being advised".
- Real Google credentials (see ADR-0003) and the deployment target.
