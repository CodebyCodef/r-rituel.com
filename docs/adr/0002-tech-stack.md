# ADR-0002 — Technology stack

- **Status:** Proposed — do not implement against this until it is Accepted
- **Date:** 2026-11-17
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

_To be completed after the brainstorming session; summarize the chosen stack,
the rejected options, and the migration path in one paragraph plus a table._
