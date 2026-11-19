# ADR-0002 — Technology stack

- **Status:** Accepted
- **Date:** 2026-11-19 (proposed 2026-11-17)
- **Deciders:** project owner

## Context

R-Rituel (rrituel.com) will take online appointments: a customer picks a
service and a time, pays or reserves, and both sides get a confirmation; staff
manage availability without double-booking.

Nothing is chosen yet. This ADR exists so the stack decision is made once, in
the open, instead of being assumed by the first file an agent creates.

## Axes to decide

| Axis | Options to weigh | What forces the answer |
| --- | --- | --- |
| Rendering | Next.js (App Router) / SvelteKit / Astro + island | SEO for service pages, booking flow interactivity |
| Backend | Server actions in the framework / separate API service | Team size, mobile client later |
| Database | PostgreSQL (managed) / SQLite for a prototype | Concurrency safety, hosting budget |
| ORM | Drizzle / Prisma / raw SQL + migrations | Type fidelity, migration workflow |
| Auth | Email magic link / passkeys / OAuth | Friction at checkout, PII obligations |
| Payments | Stripe / local processor | Country of business, deposits vs. pay-in-full |
| Email/SMS | Resend / Postmark / Twilio | Reminder reliability |
| Hosting | Vercel / Fly.io / VPS | Cost, region, cron for reminders |
| Time handling | IANA zones + UTC instants | DST correctness for slots |

## Non-negotiable constraints

- Correct DST behavior for every bookable slot. A slot is a wall-clock time in
  the business's zone, persisted as an instant plus the zone id.
- No double-booking under concurrency; the database must enforce it (exclusion
  constraint or serializable transaction), not application-level checks alone.
- Idempotent booking and payment endpoints (retries are normal, double charges
  are not).
- Customer PII minimized and deletable on request.

## Decision

Next.js 15 (App Router) with TypeScript on Vercel. Server route handlers own every
Google call, so no credential ever reaches the browser. Styling is plain CSS with
design tokens (no Tailwind, no component library), because the design skill's
token system is the single authority and a utility framework would compete with
it. Google APIs are called over REST with `fetch` rather than the `googleapis`
package: one less dependency, and the adapter stays trivially fakeable in tests.
Tests are Vitest.

There is no application database. Calendar is the authority for time and Sheets
for the record (ADR-0003).

| Axis | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 App Router | SEO for service pages, server routes for Google, one deploy target |
| Language | TypeScript, strict | Time-zone and money bugs are typed away where possible |
| Styling | Plain CSS + tokens | Design skill owns the system; no framework fighting it |
| Data | Google Calendar + Google Sheets | ADR-0003 |
| ORM | none | No relational store in v1 |
| Auth | none for customers; OAuth for the single advisor | No accounts, no PII vault |
| Payments | none in v1 | Not required to take a booking |
| Email | Google Calendar invitation | No extra provider, no deliverability work |
| Hosting | Vercel | Serverless handlers, cron for reconciliation |
| Time | UTC instants + IANA zone | DST correctness |
| Tests | Vitest | Fast, no browser needed for the domain logic |

## Rejected options

- **SvelteKit / Astro:** both viable; Next wins on the advisor's familiarity and
  on route handlers living beside the pages that use them.
- **Postgres + Prisma:** correct at ten advisors, overkill and an extra thing to
  operate at one.
- **Tailwind:** would duplicate the design token layer and encourage the
  `rounded-2xl` defaults the design skill bans.
- **`googleapis` SDK:** large for five endpoints; direct REST keeps the adapter
  small and testable.
