# 2026-11-20 — One-screen booking flow, demo mode, design-gate cleanup

**Focus:** Make rrituel.com bookable fast: collapse intake into one form, add a labelled demo backend for local use, and bring the design finish gate down to a single known false positive.
**Branch:** `master` · **Commit range:** `08e242f..none` (all work uncommitted)

## Restored context

- Start of session: domain logic, Google adapters, config and API contracts already existed; pages were multi-section (hero, 6-service grid, 3-step explainer, separate `/randevu`).
- The design finish gate reported `38 FAIL 20 WARN`; a prior checkpoint claimed `1 FAIL 20 WARN`, which turned out to be stale — the actual log was `11 FAIL 15 WARN` at 1440px before this pass.
- Nothing had been committed since `08e242f`; no session log covered the booking work.

## What changed

- `src/app/randevu/booking-flow.tsx` — rewritten as one screen: required free-text problem first, then service, contact fields, day/slot picker, single submit. Added `action`/`method` fallback, `type="tel"`, demo notice. `MIN_PROBLEM_LENGTH = 10` and slot selection kept (see Decisions).
- `src/app/page.tsx` — landing reduced to hero + `#randevu` + closing footer; service grid and 3-step section removed. `BookingFlow` reused with a 7-day horizon. H1 now names the category noun.
- `src/lib/server/demo.ts`, `src/lib/server/resolve.ts`, `src/lib/server/resolve.test.ts` — labelled in-memory calendar/ledger and `bookingMode()` / `resolveBookingDeps()`; responses carry `demo: true`; production without credentials returns `503 not_configured`.
- `src/app/api/availability/route.ts`, `src/app/api/bookings/route.ts`, `src/app/booking/[id]/page.tsx` — resolve demo vs. real Google dependencies instead of assuming credentials.
- `src/app/globals.css` — form flattened onto the container edges; day chips and slots became wrapping grids; photo uses its own aspect ratio instead of stretching to the form; section rhythm tuned per breakpoint; token `--p-ink-strong` for the tinted demo notice.
- `src/app/layout.tsx` — added `openGraph.images` and `twitter.images`.
- `src/config/booking.ts`, `src/components/site-header.tsx`, `public/assets/img/credits.json` — service/hours copy and stand-in photo credits.
- `.gitignore` — ignore graphify machine-local state (`.graphify_build_state.json`, `.graphify_labels.pending.json`).

## Decisions

- **Demo mode over failing hard locally:** without credentials, dev serves a clearly labelled in-memory calendar/ledger; real credentials always win; production fails closed with `503 not_configured`. Reason: the owner asked to see a working calendar immediately, but a fake must never be mistaken for a real booking.
- **Do not weaken validation for the checker:** the remaining gate FAIL is its form probe filling the textarea with `"Test"` without selecting a time. The handler correctly refuses to POST. Lowering `MIN_PROBLEM_LENGTH` or auto-selecting a slot would trade real correctness for a green check — rejected.
- **One screen, not a wizard:** fewer steps beat a guided multi-step flow for this owner's stated preference. Trade-off: longer single form, mitigated by the day/slot grids.
- **Design deal retained:** palette `oxblood-grey`, type `host` (Host Grotesk), radius `soft`; monogram inlined with `stroke="currentColor"`. No ADR — design-system choice, easy to restyle.

## Evidence

```
$ npm run typecheck                     # clean, no output
$ npm test                              # Test Files 7 passed (7); Tests 54 passed (54)
$ node .agents/skills/design-taste-frontend/scripts/consistency.mjs http://localhost:3000/ --page service
  1440x900  4 screens  1 FAIL  6 WARN
  1024x768  5 screens  0 FAIL  4 WARN
  820x1180  5 screens  0 FAIL  3 WARN
  768x1024  5 screens  0 FAIL  5 WARN
  390x844   6 screens  0 FAIL  2 WARN
  total 1 FAIL 20 WARN   (was 38 FAIL 20 WARN)
$ Invoke-WebRequest smoke test
  HOME 200 h1=True ; RANDEVU 200 ; AVAIL demo=True days=5
  POST1 201 demo=True ; POST2 200 created=False   (idempotency key replay)
$ graphify update .
  Code graph updated ; Rebuilt: 2811 nodes, 5559 edges, 139 communities
```

## Open questions / risks

- **What exactly is advised?** Domain/topic is still unspecified; it drives service copy and the h1. Owner to answer.
- **Confirm Turkish-only copy.** Assumed, not confirmed. Owner to answer.
- **No `.env.local`.** Only `.env.example` exists; missing `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_SHEET_ID`. Real Calendar/Sheets booking cannot be verified yet.
- **Stand-in photographs.** Wikimedia images with credits in `public/assets/img/credits.json`; replace with client photos.
- **Design gate** still reports one form FAIL that is a probe false positive; do not "fix" by weakening validation.
- **graphify labels** pending (`graphify label` not run; community set changed).

## Next actions

1. Ask the owner: what is advised (domain/topic), and is Turkish-only copy correct? Update `src/config/booking.ts` and `src/app/page.tsx` copy from the answers.
2. Create `.env.local` from `.env.example`, run `node scripts/google-auth.mjs`, then verify one real booking writes a Calendar event and a Sheets row.
3. Commit the uncommitted work in logical chunks: demo backend + tests; UI/design/accessibility; docs/graphify/.gitignore.
4. Replace stand-in photographs and re-run the finish gate; decide to record or waive the single form false positive.

## Handy commands

```powershell
npm run typecheck
npm test
npm run dev
node .agents/skills/design-taste-frontend/scripts/consistency.mjs http://localhost:3000/ --page service
graphify update .
git status --short
```
