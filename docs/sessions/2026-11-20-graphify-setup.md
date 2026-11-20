# 2026-11-20 — Graphify structural memory brought up

**Focus:** Build and commit the code knowledge graph so any agent can query
structure instead of grepping files (ADR-0001 structural layer).
**Branch:** master · **Commit range:** 3c7f839..08e242f

## Restored context

- Repo bootstrapped 2026-11-17; design skills installed 2026-11-19; booking
  spec in docs/specs/2026-11-19-booking-design.md approved. Stack: Next.js 15
  App Router, TypeScript, Vitest, Google Calendar + Sheets (no database).
- Product code is uncommitted (src/app/, src/components/, scripts/ untracked;
  src/app/globals.css, page.tsx, src/config/booking.ts modified). None of
  that was touched in this session.
- graphify-out/ did not exist; `uv` is not installed on this machine.

## What changed

- `graphify update .` — built graphify-out/: 2796 nodes, 5478 edges,
  141 communities. AST extraction only, no LLM needed. `graphify query` and
  `graphify explain` verified working (availability subgraph returns 77 nodes).
- Committed graphify-out/graph.json, GRAPH_REPORT.md, .graphify_labels.json,
  manifest.json in 08e242f ("chore(graphify): commit initial code graph").
- `.gitignore` already excludes graphify-out/graph.html (2.8 MB regenerable
  binary), cache/, .graphify_root, .graphify_labels.json.sig, 2026-*/ backups.

## Decisions

- Committed graph.json + GRAPH_REPORT.md + labels per ADR-0001. Did NOT commit
  graph.html: it is gitignored by design (regenerable, large binary), which
  deviates from ADR-0001's literal text but matches the repo's .gitignore.
- Did NOT commit pending product changes (src/app/*, public/assets/*) —
  separate logical change, left for the product session.
- Did NOT install `uv`; graphify `update`/`query`/`explain` work without it.
  Only community *labeling* (LLM backend) needs GEMINI_API_KEY or
  GOOGLE_API_KEY.

## Evidence

```
$ graphify update .
[graphify] Rebuilt: 2796 nodes, 5478 edges, 141 communities
$ graphify query "how does booking availability work?"
Graph: 2796 nodes | 77 nodes found ... (scoped subgraph)
$ git commit ... 08e242f 4 files changed
```

## Open questions / risks

- Community names are placeholders ("gate.mjs", "test_design_system_mode.py",
  "json") because no LLM backend is configured. Set GEMINI_API_KEY or
  GOOGLE_API_KEY and run `graphify label` for meaningful names (optional).
- `uv` missing: if clustering/labeling ever needed offline, install Python
  3.11+ + uv per ADR-0001.
- graphify-out/graph.json is rewritten whole on every build; expect large PR
  diffs (accepted per ADR-0001).

## Next actions

1. `graphify update .` after any product code change; commit graph.json +
   GRAPH_REPORT.md so the graph stays fresh across sessions.
2. Commit pending product changes (src/app/, src/components/, scripts/) in a
   separate commit before more feature work.
3. (Optional) Set GEMINI_API_KEY/GOOGLE_API_KEY → `graphify label` for real
   community names.

## Update — same session: caveman skill installed

Owner asked for the upstream caveman skill at
`JuliusBrussee/caveman/skills/caveman/SKILL.md` to lower chat output tokens.

- Copied `SKILL.md` verbatim to `.opencode/skills/caveman/`; added upstream
  `LICENSE` (Apache-2.0) and `NOTICE`. Verified byte-exact via `git hash-object`
  against GitHub blob SHAs: SKILL.md `9a94044…`, LICENSE `d645695…`, NOTICE
  `5b6c031…`.
- `AGENTS.md` — new "Output voice (caveman)" section: activation phrases,
  chat-prose-only scope, precedence over verification output/docs, no-hook
  status caveat, missing `ultracave`/`megacave` aliases.
- `README.md` — repository map now lists `caveman`.

Decision: single-file install, not the full plugin (no hooks, CLI, Go engine,
or aliases). Rationale: the request was one skill file; the full plugin is
large and its hook/alias machinery is not needed here. No ADR — reversible
markdown change, cheap to remove.

Caveat recorded: caveman cuts chat output only; input tokens (instructions,
file reads, tool output) are unchanged.

## Handy commands

```powershell
# restore graphify context
graphify query "<question>"
graphify explain "<symbol>"
graphify update .
git rev-parse HEAD   # compare to GRAPH_REPORT.md "Built from commit"

# verify vendored files are byte-exact to upstream
git hash-object .opencode/skills/caveman/SKILL.md
```
