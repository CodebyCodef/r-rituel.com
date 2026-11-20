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

## Handy commands

```powershell
# restore graphify context
graphify query "<question>"
graphify explain "<symbol>"
graphify update .
git rev-parse HEAD   # compare to GRAPH_REPORT.md "Built from commit"
```
