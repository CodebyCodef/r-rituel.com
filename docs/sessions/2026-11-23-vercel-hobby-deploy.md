# 2026-11-23 — Deploy prep on Vercel Hobby

**Focus:** make the project deployable on the free Vercel plan and record the
cron cadence change.
**Branch:** `master` · **Commit range:** `7969cf9..HEAD`

## Restored context

- Believed: nothing was pushed. Stale. `master` was already in sync with
  `origin/master` at `7969cf9` (`CodebyCodef/r-rituel.com`).
- Believed: Google credentials missing. Stale. `.env.local` has client ID,
  client secret, refresh token, sheet ID, calendar ID and timezone. Only
  `CRON_SECRET` and `ADMIN_EMAIL` were empty.
- Believed: 15-minute cron was fine. Wrong for Hobby: any expression that runs
  more than once per day fails the Vercel build.
- No Vercel CLI, no `.vercel` link, no `gh` CLI installed. Deploy must start
  from the Vercel dashboard.

## What changed

- `vercel.json` — cron `*/15 * * * *` replaced by `0 3 * * *` (03:00 UTC).
- `src/app/api/cron/reconcile/route.ts` — comment now says once a day.
- `src/vercel-config.test.ts` — new. Fails if a cron expression runs more than
  once per day, so the deploy-time rejection cannot come back silently.
- `.env.example` — removed unused `ADMIN_EMAIL`; documented `BOOKING_DEMO`;
  noted that `CRON_SECRET` is required in production.
- `docs/adr/0004-deployment-vercel-hobby.md` — new; supersedes only the
  15-minute cadence in ADR-0003.
- `docs/adr/README.md` — table caught up with 0002 accepted, 0003 and 0004.
- `src/lib/site-url.ts`, `src/lib/site-url.test.ts` — new. Normalises
  `SITE_URL`: adds `https://` to a bare host, drops paths, falls
  back to localhost, never throws.
- `src/app/layout.tsx`, `src/lib/server/deps.ts`, `src/lib/server/demo.ts` —
  use `resolveSiteUrl` instead of reading the env value directly.

## First deploy failure

Vercel build exited 1 while the same commit built locally. Root cause: the
dashboard value was `rrituel.com`, so `new URL()` in `layout.tsx` threw
`ERR_INVALID_URL` during page-data collection. Reproduced locally with
`SITE_URL=rrituel.com npm run build` (exit 1, `input: 'rrituel.com'`).
After the `resolveSiteUrl` change the same command builds clean.

## Decisions

- Vercel Hobby, Git integration, daily cron. Free now; Pro (~20 USD/month)
  keeps 15 minutes. → ADR-0004
- `ADMIN_EMAIL` dropped rather than implemented: nothing in `src/` read it, so
  it was a knob that did nothing. Operator alerts are structured `console.error`
  lines (`src/lib/server/alerting.ts`).
- No feature work this session: the owner will open a new Google Cloud project
  and swap credentials first.

## Evidence

```
$ npm test
 Test Files  12 passed (12)
      Tests  89 passed (89)

$ npm run typecheck
tsc --noEmit            # no output

$ npm run build
 ✓ Compiled successfully in 4.7s
 ✓ Generating static pages (5/5)
```

## Deployed

- Live on `https://www.rrituel.com`; apex `rrituel.com` answers 301 to www.
  The first deployment URL stayed behind Vercel Authentication.
- `GET /api/availability` → 502, `The OAuth client was not found.` The Google
  project behind the stored credentials is gone. Booking stays down until the
  new Google project exists.
- `GET /api/cron/reconcile` without a token → 401, as designed. With the token
  from `.env.local` → 401 as well, so the Vercel `CRON_SECRET` differs from the
  local one. Align them before claiming cron is verified.
- Design gate on the live URL: **7 FAIL / 21 WARN**. `container-edges` is the
  502 notice inside the booking panel; `section-gaps` is 179px against a 450px
  median at 1024 and 820. Re-run after credentials before calling them layout
  bugs.
- Canonical mismatch: `SITE_URL=https://rrituel.com`, but the site serves on
  `www`. Either make the apex primary in Vercel or set `SITE_URL` to the www
  origin.
- `NEXT_PUBLIC_SITE_URL` renamed to `SITE_URL` (commit `61866d6`); no client
  component read it, so the prefix only inlined a public domain.

## Next feature — shift import (brainstorm open, nothing approved)

- Owner wants: upload a shift CSV, derive free hours outside work, cap two
  appointments per day, and a dashboard to view and change appointments.
- Stack call: TypeScript stays. No .NET, Python or PHP service for one parser.
- Cheaper path raised: an ICS or shared-calendar subscription would let the
  existing `freebusy` call cover work hours with no parser at all. Owner to
  check whether the shift system offers one.
- Still unknown: CSV columns and date/time format, dated shifts versus a fixed
  weekly pattern, and how often a new file arrives.

## Open questions / risks

- Hobby terms are non-commercial, personal use. A paid appointment business is
  outside them; decide Pro before real customers. Owner.
- OAuth consent screen in testing mode expires refresh tokens after 7 days.
  Publish it before launch. ADR-0003 follow-up still open.
- Owner is moving to a new Google Cloud project: new client ID, secret, refresh
  token, and a new Sheet.
- Vercel `CRON_SECRET` and `.env.local` `CRON_SECRET` disagree.

## Next actions

1. Owner: create the Google Cloud project, OAuth client, refresh token and
   Sheet; replace the five `GOOGLE_*` variables in Vercel; redeploy.
2. Owner: copy `CRON_SECRET` from `.env.local` into Vercel, then redeploy.
3. Owner: choose the canonical host (apex or www) and align `SITE_URL`.
4. Resume: send the shift CSV header plus two rows, or say whether an ICS link
   exists. Then finish the brainstorm, write the design, and plan.
5. After credentials: re-run the availability probe and the design gate.

## Handy commands

```powershell
# local verification before a deploy
npm test; npm run typecheck; npm run build

# which keys are set, without printing values
node -e "const fs=require('fs');for(const l of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Za-z0-9_]+)\s*=(.*)$/);if(m)console.log(m[1],m[2].trim()?'SET':'EMPTY')}"

# cron smoke test against a running server
curl "http://localhost:3000/api/cron/reconcile" -H "Authorization: Bearer $env:CRON_SECRET"
```
