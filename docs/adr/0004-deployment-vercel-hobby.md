# ADR-0004 — Deployment on Vercel Hobby with a daily reconciliation cron

- **Status:** Accepted
- **Date:** 2026-11-23
- **Deciders:** project owner
- **Related:** ADR-0002, ADR-0003

## Context

ADR-0003 schedules reconciliation every 15 minutes. ADR-0002 keeps hosting on
Vercel. The project launches with no recurring cost, so the first deployment
targets the Hobby plan.

Hobby rejects any cron expression that runs more than once per day. The build
fails with:

> Hobby accounts are limited to daily cron jobs. This cron expression would run
> more than once per day.

A `*/15 * * * *` schedule therefore cannot ship on Hobby at all.

## Decision

Deploy through Vercel's Git integration on the **Hobby** plan.

`vercel.json` schedules `/api/cron/reconcile` at `0 3 * * *` (03:00 UTC, about
06:00 in `Europe/Istanbul`). Hobby runs it somewhere inside 03:00–03:59 UTC and
does not retry a failed run.

This record supersedes only the "every 15 minutes" cadence in ADR-0003. The
reconciliation behaviour itself (Calendar is the authority, rows marked
`moved` / `cancelled`) is unchanged.

Supporting choices:

- `CRON_SECRET` must be set in the production environment. Without it the route
  answers `503` by design, so a free deployment would otherwise log a failed
  invocation every day.
- `NEXT_PUBLIC_SITE_URL` must be the deployed origin, not `localhost`, because
  the manage link in the calendar invitation is built from it.
- Deployment happens from the Vercel dashboard, not the CLI, so no local Vercel
  login or `.vercel` link is required.

## Consequences

**Positive**

- Zero monthly cost at launch. One less service to operate.
- The build passes on Hobby; the schedule matches what the plan can honour.
- No code change to the route; only the expression and one comment.

**Negative / accepted**

- Drift between the Sheet and the Calendar can last up to a day instead of 15
  minutes. Accepted while the advisor checks the calendar manually.
- Hobby terms describe the plan as non-commercial, personal use. A business
  taking paid appointments is outside those terms; move to Pro before the site
  is used commercially if Vercel enforces it. Recorded here so it is a known
  risk, not a surprise.
- Hobby fires within the scheduled hour and never retries. The job is
  idempotent, so a missed run only delays reconciliation.
- Vercel now calls Cron Jobs a legacy feature and points to Schedules. Revisit
  when Schedules leave beta.

## Alternatives considered

| Alternative | Why not now |
| --- | --- |
| Vercel Pro, keep 15 minutes | ~20 USD/month before the first customer. Revisit when volume justifies it. |
| Hobby plus external scheduler every 15 min | Free and closer to ADR-0003, but adds a second account, a secret to rotate, and another failure surface. Keep as the fallback if daily drift hurts. |
| Vercel Schedules (beta) | The migration guide allows a 15-minute interval on Hobby, but the feature is in beta and outside the stable contract. Revisit after GA. |
| Drop the cron and reconcile by hand | Loses the automatic `moved` / `cancelled` detection that ADR-0003 treats as a first-class case. |

## Follow-ups

- [ ] Decide Pro versus Hobby before the site takes commercial bookings.
- [ ] Set `CRON_SECRET` in the production environment before the first deploy.
- [ ] Re-check Vercel Schedules once it is generally available.
