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
  `NEXT_PUBLIC_SITE_URL`: adds `https://` to a bare host, drops paths, falls
  back to localhost, never throws.
- `src/app/layout.tsx`, `src/lib/server/deps.ts`, `src/lib/server/demo.ts` —
  use `resolveSiteUrl` instead of reading the env value directly.

## First deploy failure

Vercel build exited 1 while the same commit built locally. Root cause: the
dashboard value was `rrituel.com`, so `new URL()` in `layout.tsx` threw
`ERR_INVALID_URL` during page-data collection. Reproduced locally with
`NEXT_PUBLIC_SITE_URL=rrituel.com npm run build` (exit 1, `input: 'rrituel.com'`).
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

## Open questions / risks

- Hobby terms are non-commercial, personal use. A paid appointment business is
  outside them; decide Pro before real customers. Owner.
- `NEXT_PUBLIC_SITE_URL` is still `http://localhost:3000`. Set it to the real
  origin in Vercel or the manage link in the calendar invitation is wrong.
- OAuth consent screen in testing mode expires refresh tokens after 7 days.
  Publish it before launch. ADR-0003 follow-up still open.
- Owner intends to move the project to a new Google Cloud project, which means
  new client ID, secret and refresh token, and a new Sheet.

## Next actions

1. Owner: import `CodebyCodef/r-rituel.com` in the Vercel dashboard, framework
   preset Next.js, root directory `./`.
2. Owner: add the production env vars from `.env.example`, including
   `CRON_SECRET` copied from `.env.local` (64 hex chars).
3. Owner: set `NEXT_PUBLIC_SITE_URL` to the deployed origin, then redeploy.
4. After the Google account swap: update the five `GOOGLE_*` variables, redeploy,
   and verify one real booking plus one `GET /api/cron/reconcile` with the bearer
   token.
5. Then run `brainstorming` for the next feature.

## Handy commands

```powershell
# local verification before a deploy
npm test; npm run typecheck; npm run build

# which keys are set, without printing values
node -e "const fs=require('fs');for(const l of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Za-z0-9_]+)\s*=(.*)$/);if(m)console.log(m[1],m[2].trim()?'SET':'EMPTY')}"

# cron smoke test against a running server
curl "http://localhost:3000/api/cron/reconcile" -H "Authorization: Bearer $env:CRON_SECRET"
```
