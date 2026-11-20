# R-Rituel

Online appointment booking for **rrituel.com**.

Status: **bootstrap**. Tooling and memory are wired up; the product stack is
not chosen yet (see `docs/adr/0002-tech-stack.md`, pending).

## Repository map

| Path | Purpose |
| --- | --- |
| `AGENTS.md` | How agents (and people) work in this repo. Start here. |
| `opencode.json` | OpenCode project config (Superpowers plugin). |
| `.opencode/skills/` | Project skills: `graphify`, `session-memory`, `caveman` (terse chat output). |
| `docs/adr/` | Architecture decision records, numbered, immutable once accepted. |
| `docs/specs/` | Agreed product/technical designs from the brainstorming phase. |
| `docs/sessions/` | Session logs and their index: durable episodic memory. |
| `graphify-out/` | Generated knowledge graph (`graph.json`, `GRAPH_REPORT.md`, `graph.html`). |

## Getting started

```powershell
# restore context at the start of a session
Get-Content docs/sessions/INDEX.md

# query the code graph instead of grepping
graphify query "how does booking availability work?"
graphify explain "BookingService"

# refresh the graph after changing code (AST only, no API cost)
graphify update .
```

## Working rules

1. **Design before code.** New features start with the `brainstorming` skill and
   an agreed spec in `docs/specs/`.
2. **Tests before implementation.** See `test-driven-development`.
3. **Verify before claiming done.** Paste the command output, not the hope.
4. **Record what happened.** End a session with a log in `docs/sessions/`.
5. **Decisions are written down.** One ADR per irreversible choice.

## Superseded / pending

- [ ] ADR-0002: tech stack, hosting, and payments provider
- [ ] ADR-0003: booking domain model (services, staff, slots, time zones)
- [ ] ADR-0004: auth model for customers vs. staff
