# ADR-0001 — Agent tooling and project memory baseline

- **Status:** Accepted
- **Date:** 2026-11-17
- **Deciders:** project owner

## Context

R-Rituel is greenfield and will be built largely through coding agents across
many sessions. Two failure modes appear immediately:

1. **Process drift.** Agents jump to code, skip design, and claim success
   without verification.
2. **Context loss.** Each new session re-discovers the repository, re-litigates
   settled decisions, and forgets what was in flight.

## Decision

Adopt three complementary layers, each with one job.

| Layer | Tool | Where it lives |
| --- | --- | --- |
| Process (how work happens) | Superpowers skills, installed as an OpenCode plugin | `opencode.json` → `plugins` |
| Structural memory (how code connects) | graphify (tree-sitter AST → knowledge graph) | `graphify-out/graph.json` |
| Episodic memory (what happened, what's next) | `session-memory` project skill + logs | `docs/sessions/` |

Supporting choices:

- Decisions are recorded as numbered ADRs and auto-loaded via
  `opencode.json` → `instructions`, so agents cannot "forget" a settled choice.
- The graph is committed (`graph.json`, `GRAPH_REPORT.md`, `graph.html`); the
  AST cache is ignored (`.gitignore`) because it is machine-local and large.
- `AGENTS.md` is the single source of truth; `CLAUDE.md` just imports it, so
  Claude Code and OpenCode read the same rules.

## Consequences

**Positive**

- A fresh session can reconstruct state from three cheap reads: `AGENTS.md`,
  `docs/sessions/INDEX.md`, `graphify query`.
- Process skills are versioned with the project, not in someone's memory.
- Code questions resolve against a scoped subgraph instead of whole-file reads.

**Negative / accepted costs**

- `graphify-out/graph.json` is regenerated wholesale: large, noisy diffs in PRs.
  This is expected and must not be "fixed" by skipping rebuilds.
- The Superpowers plugin tracks the git default branch, so an upstream change
  can alter behavior between sessions. Pin a tag in `opencode.json` if that
  becomes a problem.
- Two installed toolchains: Node.js (OpenCode plugin) and Python 3.11+ with
  `uv` (graphify).

**Neutral**

- Session logs are prose, so they can rot. The `session-memory` skill's review
  step is the mitigation; delete a stale log rather than trusting it.

## Alternatives considered

| Alternative | Why not now |
| --- | --- |
| Copy the skills into `.claude/skills` by hand | No update path, drifts from upstream. |
| MCP memory server (e.g. Graphiti-style temporal graph) | Extra service to run and back up; graphify gives the structural half locally with zero infrastructure. Revisit if cross-repo memory is needed. |
| grep/read only, no graph | Works at 10 files; degrades badly and burns context as the repo grows. |
| Long-lived single chat thread as "memory" | Dies with the context window; not shareable, not reviewable. |

## Follow-ups

- [ ] Pin the Superpowers plugin to a tag once the workflow is proven.
- [ ] Decide whether customer-facing docs also belong in the graph (`--wiki`).
