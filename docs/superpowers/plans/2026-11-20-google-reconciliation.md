# Google Reconciliation and Operator Alerting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mark Sheet rows `moved`/`cancelled` when the advisor edits Google Calendar directly, run the check every 15 minutes, and alert an operator when Google access fails.

**Architecture:** Add two narrow gateway reads (`getEvent`, `listConfirmed`) so a pure domain function can compare the Sheet to Calendar. A Vercel cron GET calls that domain function with the real deps. Auth failures are never swallowed: they rethrow to the route, which emits a structured log the operator can alert on. Everything remains fakeable, so all logic is tested without network.

**Tech Stack:** Next.js 15 App Router route handler, TypeScript strict, existing Google REST adapters, Vitest, Vercel cron. No new dependencies.

**Spec:** `docs/specs/2026-11-19-booking-design.md` (division of truth, Editing) and `docs/adr/0003-google-integration.md` (follow-ups: reconciliation cron, alerting on 401/403).

## Global Constraints

- Instants stored and compared as UTC ISO strings; business zone rendered explicitly (`Europe/Istanbul` default).
- Calendar is authority for *time*; Sheet is authority for the *record*. Reconciliation writes status only — it never edits the event or the row's times.
- Google APIs over REST with `fetch`; no `googleapis` package, no new dependency.
- No application database. Secrets only in `.env.local` (git-ignored); config uses `{env:VAR}`.
- Turkish-first copy. Domain language from the spec wins.
- Every task ends with `npm run typecheck` and `npm test` green before its commit.

## Review Focus

- **Event deleted in Calendar** → row becomes `cancelled`, no throw. Test: Task 2.
- **Event moved in Calendar** → row becomes `moved`, status only. Test: Task 2.
- **Google 401/403** → structured operator alert, cron answers 502, no row silently changed. Tests: Tasks 3 and 4.
- **Unauthenticated cron call** → 401 unless the Bearer token matches `CRON_SECRET`. Test: Task 4.
- **One bad row** → counted in `errors`, remaining rows still processed. Test: Task 2.

---

### Task 1: Gateway reads for reconciliation

**Files:**
- Modify: `src/lib/google/types.ts`
- Modify: `src/lib/google/calendar.ts`
- Modify: `src/lib/google/sheets.ts`
- Modify: `src/lib/testing/fakes.ts`
- Test: `src/lib/google/calendar.test.ts`, `src/lib/google/sheets.test.ts`

**Interfaces:**
- Produces: `CalendarEventSnapshot = { start: string; end: string }` (UTC ISO), `CalendarGateway.getEvent(eventId: string): Promise<CalendarEventSnapshot | null>` (null only on 404/410), `LedgerGateway.listConfirmed(since: Date): Promise<AppointmentRow[]>`.
- Both fakes implement the new methods; `FakeCalendar.events` already holds `FakeEvent` with `start`/`end` Dates, so `getEvent` reads from it.

- [ ] **Step 1: Write failing tests**

`calendar.test.ts`: `getEvent` returns ISO start/end for a 200 with `start.dateTime`/`end.dateTime`; returns `null` for 404 and 410; throws `GoogleApiError` for 500; throws on a 200 missing `start.dateTime`.
`sheets.test.ts`: `listConfirmed(since)` returns only `status === "confirmed"` rows with `startsAt >= since`; rows with an unparseable `startsAt` are skipped.

- [ ] **Step 2: Run tests to confirm they fail**

Run: `npm test -- src/lib/google/calendar.test.ts src/lib/google/sheets.test.ts`
Expected: FAIL — methods not defined.

- [ ] **Step 3: Implement the adapters**

`calendar.ts`: `GET ${calendarPath}/events/${encodeURIComponent(eventId)}`. Capture `response.status`; return `null` for 404/410 before calling `readResponse`. Parse the body with `asObject`/`asString` and return `new Date(value).toISOString()` for each of `start.dateTime` and `end.dateTime`; throw `Error("Calendar events.get returned no start/end")` on missing or invalid values.
`sheets.ts`: reuse the private `readGrid()` and `toRow()`; filter as pinned above. Compare with `Date.parse(row.startsAt) >= since.getTime()`, guarding `NaN`.
`fakes.ts`: add the two methods with the same contract.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- src/lib/google/calendar.test.ts src/lib/google/sheets.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "feat(google): add event read and confirmed-row query for reconciliation"`

### Task 2: Reconciliation domain

**Files:**
- Create: `src/lib/reconcile.ts`
- Test: `src/lib/reconcile.test.ts`

**Interfaces:**
- Consumes: Task 1's `getEvent`, `listConfirmed`.
- Produces: `RECONCILE_LOOKBACK_HOURS = 24`; `ReconcileDeps = { calendar: CalendarGateway; ledger: LedgerGateway; now: () => Date; lookbackHours?: number }`; `ReconcileResult = { scanned: number; cancelled: number; moved: number; errors: number }`; `reconcile(deps: ReconcileDeps): Promise<ReconcileResult>`.

- [ ] **Step 1: Write failing tests**

Using the fakes: event deleted → `cancelled: 1` and the row's status updated; event start changed → `moved: 1`; unchanged event → all counters zero; a row without `calendarEventId` is skipped; `listConfirmed` is called with `now - lookbackHours`; one adapter throwing a plain `Error` for a row increments `errors` and later rows are still processed; a `GoogleApiError(401)` rethrows.

- [ ] **Step 2: Run tests to confirm they fail**

Run: `npm test -- src/lib/reconcile.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `reconcile`**

Compute `since` from `deps.now()` and `deps.lookbackHours ?? RECONCILE_LOOKBACK_HOURS`. Iterate rows from `listConfirmed(since)`. Compare `event.start` to `row.startsAt` with string equality of ISO instants. Call `updateStatus(row.id, ...)` only when a change is needed. Catch per-row errors into `errors`, except `GoogleApiError` with `isAuthFailure`, which must propagate.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- src/lib/reconcile.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "feat(reconcile): mark moved and cancelled rows from calendar state"`

### Task 3: Operator alerting on Google auth failures

**Files:**
- Create: `src/lib/server/alerting.ts`
- Modify: `src/lib/booking.ts`
- Modify: `src/lib/server/deps.ts`
- Test: `src/lib/server/alerting.test.ts`, `src/lib/booking.test.ts`

**Interfaces:**
- Produces: `alertOnGoogleError(context: string, error: unknown): void`.
- Consumes/extends: `BookingDeps.onUpstreamError?: (error: unknown) => void`, invoked at every site that maps a caught error to `upstream_error`.

- [ ] **Step 1: Write failing tests**

`alerting.test.ts`: spy on `console.error`; a `GoogleApiError(401)` and `GoogleApiError(403)` each emit exactly one line of JSON containing `alert: "google_auth_failure"`, `context`, `status`, and `message`; a `GoogleApiError(500)` and a plain `Error` emit nothing.
`booking.test.ts`: supply a fake `onUpstreamError` and assert it is called with the original `GoogleApiError` when `calendar.listBusy` throws 401.

- [ ] **Step 2: Run tests to confirm they fail**

Run: `npm test -- src/lib/server/alerting.test.ts src/lib/booking.test.ts`
Expected: FAIL — module/field not found.

- [ ] **Step 3: Implement**

`alerting.ts`: emit `console.error(JSON.stringify({ level: "error", alert: "google_auth_failure", context, status, message }))` only for `error instanceof GoogleApiError && error.isAuthFailure`.
`booking.ts`: add the optional field and call it inside each caught error branch that returns `upstream_error`.
`deps.ts`: set `onUpstreamError: (error) => alertOnGoogleError("booking", error)`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- src/lib/server/alerting.test.ts src/lib/booking.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "feat(alerting): surface Google auth failures to operators"`

### Task 4: Cron endpoint and scheduling

**Files:**
- Create: `src/lib/server/cron-auth.ts`
- Create: `src/app/api/cron/reconcile/route.ts`
- Create: `vercel.json`
- Modify: `.env.example`
- Test: `src/lib/server/cron-auth.test.ts`

**Interfaces:**
- Consumes: Task 2's `reconcile` and `RECONCILE_LOOKBACK_HOURS`; Task 3's `alertOnGoogleError`; `bookingMode` and `resolveBookingDeps`.
- Produces: `isAuthorizedCronRequest(request: Request, secret: string | undefined, nodeEnv: string | undefined): boolean`.

- [ ] **Step 1: Write failing tests**

`cron-auth.test.ts`: no secret + development → `true`; no secret + production → `false`; correct `Authorization: Bearer <secret>` → `true`; wrong or absent token with a secret set → `false`. Compare with `timingSafeEqual` from `node:crypto`, guarding unequal lengths.

- [ ] **Step 2: Run tests to confirm they fail**

Run: `npm test -- src/lib/server/cron-auth.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

`cron-auth.ts`: as pinned above.
`route.ts`: `export const dynamic = "force-dynamic"`; a `GET` handler returning 401 when unauthorised, 503 `not_configured` when no secret in production. When `bookingMode() !== "google"`, return 200 `{ skipped: true, reason: mode, demo: mode === "demo" }` — reconciliation must not touch the in-memory demo store. Otherwise call `reconcile({ ...resolveBookingDeps(), now: () => new Date(), lookbackHours: RECONCILE_LOOKBACK_HOURS })`. On a thrown error call `alertOnGoogleError("cron.reconcile", error)` and answer 502 `upstream_error`. On success answer 200 with the result plus `demo: false`.
`vercel.json`: `{ "crons": [{ "path": "/api/cron/reconcile", "schedule": "*/15 * * * *" }] }`.
`.env.example`: add `CRON_SECRET=` under the Site section with a comment that Vercel sends it as a Bearer token.

- [ ] **Step 4: Run tests, typecheck, and smoke-check the route**

Run: `npm test -- src/lib/server/cron-auth.test.ts; npm run typecheck; Invoke-RestMethod http://localhost:3000/api/cron/reconcile`
Expected: tests PASS; route answers `{ skipped: true, reason: "demo", demo: true }` in development.

- [ ] **Step 5: Commit**

`git commit -m "feat(cron): reconcile calendar and sheet every 15 minutes"`

### Task 5: Memory and graph refresh

**Files:**
- Create: `docs/sessions/2026-11-20-google-reconciliation.md`
- Modify: `docs/sessions/INDEX.md`

- [ ] **Step 1: Write the session log from evidence**, following `.opencode/skills/session-memory/SKILL.md`. Record the two unresolved decisions (what is advised; Turkish-only copy) as open questions. Append one INDEX row, newest last.

- [ ] **Step 2: Refresh the structural graph**

Run: `graphify update .`
Expected: `Code graph updated`. A stderr warning about pending labels is expected; it is not a failure.

- [ ] **Step 3: Commit**

`git commit -m "chore(docs): record reconciliation session and refresh graph"`

## Self-review notes

- Spec coverage: division of truth (Task 2), `moved`/`cancelled` (Task 2), 15-min cron (Task 4), alerting on 401/403 (Tasks 3–4), no double source of truth (status-only writes), fakeability (Tasks 1–2). The spec's "Left to the builder" items (session names, advisor bio, real credentials) are not code and stay open.
- Rejected: editing Sheet time columns on `moved` (Calendar is the time authority; status alone tells the advisor to look); adding an email provider (no provider chosen in ADR-0002, would need a new vendor decision); a lock service (ADR-0003 explicitly defers it).
