# 2026-11-20 — Google reconciliation and operator alerting

**Focus:** make Calendar edits show up in the Sheet record, run that check every 15 minutes, and alert an operator when Google access expires.
**Branch:** `master` · **Commit range:** `7658c46..9b750ab`

## Restored context

- ADR-0003 named two missing follow-ups: the reconciliation cron and alerting on Google `401/403`. This session implements both; see `docs/superpowers/plans/2026-11-20-google-reconciliation.md`.
- The earlier booking/UI work was still uncommitted. It was committed first in three logical chunks (`3092749`, `fbfad17`, `7658c46`) so each plan task commits only its own files.
- Executed inline on `master` rather than in a worktree: the owner asked to proceed and did not request isolation; a worktree would have orphaned the running dev server.

## What changed

- `src/lib/google/calendar.ts`, `src/lib/google/sheets.ts`, `src/lib/google/types.ts` — `getEvent` (404/410 → `null`) and `listConfirmed(since)` gateway reads; `CalendarEventSnapshot` added.
- `src/lib/reconcile.ts` — pure domain compare: event gone → row `cancelled`, event start changed → row `moved`, 24-hour default lookback. Tested by `src/lib/reconcile.test.ts`.
- `src/lib/server/alerting.ts` — one structured `console.error` line for `GoogleApiError` with `isAuthFailure`; silent otherwise.
- `src/lib/booking.ts` — optional `onUpstreamError` hook called at all six `upstream_error` sites; wired in `src/lib/server/deps.ts`.
- `src/lib/server/cron-auth.ts` — constant-time Bearer-token check; open in development without a secret, closed in production.
- `src/app/api/cron/reconcile/route.ts` — `GET`, skips demo/unconfigured modes, alerts on thrown upstream errors, answers 502.
- `vercel.json` — `*/15 * * * *` → `/api/cron/reconcile`; `.env.example` — `CRON_SECRET`.

## Decisions

- **Status-only reconciliation writes.** Calendar is the authority for time; marking a row `moved` tells the advisor to look, without creating a second time record. Rejected: copying the new event start into the Sheet.
- **Per-row non-auth errors are counted and skipped; auth errors rethrow.** One bad row must not hide the rest; a dead refresh token affects every row, so it must reach the route's alert instead of a clean report.
- **Reconciliation skips demo mode.** The in-memory store has no Calendar to compare against, so a `cancelled` result would be fiction.
- **Route answers 503 before 401 when `CRON_SECRET` is missing in production.** `isAuthorizedCronRequest` pins "no secret in production → false", so auth-first would have made the planned 503 unreachable. An unauthenticated caller learns the variable name; no data is served.
- TDD observed RED before each implementation: missing methods, missing module, missing alert module/hook, missing cron-auth module.

## Evidence

```
$ npm test                         # after Task 4
 Test Files  10 passed (10)
      Tests  77 passed (77)

$ npm run typecheck                # after each task
 tsc --noEmit                       # no output, exit 0

$ Invoke-WebRequest http://localhost:3000/api/cron/reconcile
STATUS 200
{"skipped":true,"reason":"demo","demo":true}
```

Five task commits: `c138764`, `7fff0aa`, `c3bc1eb`, `9b750ab` (plus `3554413`, the separately added caveman skill). All tests and typechecks were green before each commit.

## Open questions / risks

- **What exactly is advised (domain/topic)?** Owner. Blocks real service names, calendar summaries and SEO copy.
- **Is Turkish-only copy right?** Owner. All customer-facing strings and the Sheet header are currently Turkish.
- No `.env.local` exists. Real Google booking and reconciliation are unverified; only demo mode and the auth/config branches were exercised.
- ADR-0003: the OAuth consent screen in "testing" mode expires refresh tokens after 7 days. Must be published before launch.
- The design checker still reports one false-positive `forms` FAIL. Do not weaken `MIN_PROBLEM_LENGTH = 10` or slot selection to clear it.

## Next actions

1. Ask the owner the two open questions above; record the answers in `docs/specs/` or an ADR if they change the domain model.
2. When ready to go live, create `.env.local` from `.env.example` and obtain `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` (via `node scripts/google-auth.mjs`) and `GOOGLE_SHEET_ID`; set `CRON_SECRET`. No API key is needed.
3. Publish the OAuth consent screen, then verify one real booking end-to-end and one direct Calendar move followed by `GET /api/cron/reconcile`.
4. Run `graphify update .` after the code commits and commit the refreshed graph.
5. Re-run `node .agents/skills/design-taste-frontend/scripts/consistency.mjs http://localhost:3000/ --page service` after any UI change.

## Handy commands

```powershell
npm test
npm run typecheck
Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/cron/reconcile
graphify update .
```
