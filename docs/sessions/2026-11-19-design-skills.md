# 2026-11-19 — Product direction and design skills

**Focus:** Install the requested design skills, capture what R-Rituel actually
does, and unblock the design phase.
**Branch:** `main` · **Commit range:** `0e303f4..HEAD`

## Restored context

- Repo was bootstrapped on 2026-11-17 with Superpowers, graphify, session logs,
  and ADRs. Nothing product-related existed.
- Owner is the advisor themselves, not an agency: one calendar, one person
  taking appointments, tracking them in Google Calendar.

## What changed

- `.opencode/skills/ui-ux-pro-max` + sibling skills (`brand`, `design`,
  `design-system`, `ui-styling`, `banner-design`, `slides`) — installed with
  `npx ui-ux-pro-max-cli init --ai opencode`. Searchable style/palette/type
  data and a design-system generator.
- `.opencode/skills/design-taste` + 14 curated `taste-*` skills — copied from
  `madebymustafa/design-taste` (MIT). Core anti-slop skill, two genre packs
  (`quiet-luxury`, `editorial-minimal`), and the craft/code skills. The other
  eight genre packs were deliberately not installed.
- `.agents/skills/apple-design` — `dickwu/apple-design-skill` (HIG reviewer,
  123 guideline pages). Installed by shallow clone after the `skills` CLI was
  interrupted mid-write twice.
- `AGENTS.md` — new "Design skills" section: which skill for which job and the
  rules that follow (one genre pack, tokens only, accessibility gate).

## Decisions

- Curate design-taste to core + 2 genre packs instead of installing all 24.
  Reason: 10 competing identities in the skill list makes the agent average
  them, which is the exact failure the pack exists to prevent.
- `apple-design` treats craft and platform conventions; it is a reviewer, not
  the visual identity.
- Google Calendar integration architecture is **not** decided yet — see below.

## Evidence

```
$ npx ui-ux-pro-max-cli init --ai opencode
info Installing for: OpenCode (.opencode/skills/)
success UI/UX Pro Max installed successfully!

$ Get-ChildItem .opencode/skills -Directory
banner-design brand design design-system design-taste editorial-minimal
graphify quiet-luxury session-memory slides taste-* ui-styling ui-ux-pro-max

$ Get-Content .agents/skills/apple-design/SKILL.md -TotalCount 2
---
name: apple-design
```

## Open questions / risks

- What is actually being advised (domain) — needed for copy, trust signals, and
  the palette; the design brief is otherwise guesswork.
- Logo file has not been provided; no image exists in the repo or Desktop root.
- Google Calendar is the tracking system. Unresolved: is it the source of truth
  for availability, or a mirror of the site's own bookings? This decides the
  auth model, conflict handling, and whether bookings survive a revoked token.
- Payments and reminders are out of scope until the above is settled.

## Next actions

1. Owner answers: Google Calendar as source of truth or mirror; what is advised;
   logo file path.
2. Lay out two integration approaches and pick one (see `docs/specs/`).
3. Write `docs/specs/2026-11-19-booking-design.md` and accept ADR-0002.
4. Only then scaffold (writing-plans → first failing test).
