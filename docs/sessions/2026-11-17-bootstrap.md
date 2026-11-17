# 2026-11-17 — Repo bootstrap and agent memory setup

**Focus:** Turn an empty directory into a repository where an agent can design
and build rrituel.com without losing context between sessions.
**Branch:** `main` · **Commit range:** initial commit

## Restored context

- Nothing to restore: empty directory, no git repo, no prior decisions.
- Owner intent: an online appointment site on the rrituel.com domain, built with
  agents; explicitly asked for Superpowers skills and graphify persistence
  before any product work.

## What changed

- `opencode.json` — registers the Superpowers plugin
  (`superpowers@git+https://github.com/obra/superpowers.git`) and loads
  `AGENTS.md` + ADRs as instructions.
- `AGENTS.md` — project charter: Superpowers workflow table, memory layers,
  domain conventions, and the graphify query-first block written by graphify.
- `CLAUDE.md` — imports `AGENTS.md` so Claude Code and OpenCode share one source
  of truth.
- `.opencode/skills/session-memory/SKILL.md` — restore/persist procedure for
  episodic memory.
- `.opencode/skills/graphify/` + `.opencode/plugins/graphify.js` — installed by
  `graphify install --project --platform opencode` (structural memory + a
  reminder hook before the first shell command of a session).
- `docs/adr/0001`, `docs/adr/0002`, `docs/sessions/` — decision log, pending
  stack decision, and the session log format.

## Decisions

- Three memory layers instead of one: process (skills), structure (graph),
  episodes (logs). → ADR-0001.
- Commit the graph, ignore the AST cache. → ADR-0001.
- Keep the stack undecided until a brainstorming session; ADR-0002 stays
  `Proposed` so no agent invents a framework. → ADR-0002.

## Evidence

```
$ opencode --version
opencode v2.3.0

$ python -m uv tool install graphifyy
Installed 2 executables: graphify, graphify-mcp

$ graphify install --project --platform opencode
  skill installed  ->  .opencode\skills\graphify\SKILL.md
graphify section written to C:\Users\muham\Desktop\R-Rituel\AGENTS.md
  .opencode\plugins\graphify.js  ->  tool.execute.before hook written
```

Superpowers skills became available to the session immediately after the plugin
line was added (global `skill` list now includes `brainstorming`,
`test-driven-development`, `verification-before-completion`, …).

## Open questions / risks

- Stack, auth, payments, and email provider: unanswered (ADR-0002).
- The Superpowers plugin tracks upstream `main`; behavior may change between
  sessions. Pin a tag if that happens.
- No CI yet; verification is local commands only.

## Next actions

1. Load the `brainstorming` skill and run a session on the booking product:
   who books, what is bookable, what happens at payment, what staff need.
2. Write the agreed answers into `docs/specs/0001-booking-product.md` and accept
   ADR-0002 with the chosen stack.
3. Only then scaffold the app (first task from `writing-plans`).

## Handy commands

```powershell
graphify query "how does session memory work?"
graphify update .          # refresh graph after code changes (no API cost)
Get-Content docs/sessions/INDEX.md
```
