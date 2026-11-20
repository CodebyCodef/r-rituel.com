# Agent instructions — R-Rituel

Project: online appointment booking for **rrituel.com**.
Current phase: bootstrap. There is no application code yet; the stack is
undecided (see `docs/adr/`). Do not invent commands, frameworks, or folder
layouts that are not recorded in an accepted ADR or spec.

## Workflow (Superpowers)

The `superpowers` plugin is installed and its skills are authoritative for *how*
work happens here:

| Situation | Skill to invoke first |
| --- | --- |
| Any new feature, page, endpoint, or behavior change | `brainstorming` |
| A bug, failing test, or "why is this broken" | `systematic-debugging` |
| Spec agreed, work spans more than one commit | `writing-plans` |
| Implementing an approved plan | `executing-plans` or `subagent-driven-development` |
| Writing any implementation code | `test-driven-development` |
| About to say "done", "fixed", or "passing" | `verification-before-completion` |
| Finishing a branch | `finishing-a-development-branch` |

Rules that follow from those skills:

1. No implementation code before an approved spec in `docs/specs/`.
2. No production code before a failing test.
3. Never claim success without pasting the verifying command and its output.
4. Ask before choosing something expensive to reverse (stack, database, auth,
   payment provider). Record the answer as an ADR.

## Output voice (caveman)

`.opencode/skills/caveman/` holds the upstream `caveman` skill verbatim
(Apache-2.0; licence and NOTICE included). It lowers **chat output** tokens:
terse sentences, answer first, technical payload untouched. Say `/caveman`,
"caveman mode", "be brief", or "less tokens" to activate; it stays on for the
session until "stop caveman" or "normal mode".

Precedence: caveman changes chat prose only. Superpowers workflow, pasted
verification output, code, comments, commits, docs, session logs, questions and
options stay in full sentences. Security warnings and irreversible actions are
always full prose. No hook is installed here, so `/caveman status` must append
`(not tracked by this host)`. Its `/caveman ultra` and `/caveman wenyan` aliases
need the `ultracave` / `megacave` skills, which are not installed.

## Design skills

Installed project-locally: `.opencode/skills/` (UI/UX Pro Max family) and
`.agents/skills/` (`design-taste-frontend`, `apple-design`). Not optional
polish — load them before writing UI.

| Need | Skill |
| --- | --- |
| Pick a visual direction for the product category | `ui-ux-pro-max` (searchable styles, palettes, font pairings, stack rules) |
| Building, redesigning, or restyling any page | `design-taste-frontend` — deals palette + type + hero layout, enforces one system and one section per screen, real photographs, then checks itself in a real browser |
| Brand, logo, social assets | `brand`, `design`, `ui-styling` |
| Reviewing craft and platform conventions | `apple-design` |

Rules that follow:

- Load `design-taste-frontend` before writing any page. Start from its
  `assets/starter.html` + `assets/system.css` unless the project already has a
  stack, and let `scripts/start.mjs` deal the palette and type. Do not hand-pick
  the defaults it exists to avoid.
- R-Rituel's page kind is `service`: photographs, typography and flat colour.
  No shaders, WebGL or scroll-scene effects on this site.
- No page is "done" until its checker and finish gate are clean:
  `node .agents/skills/design-taste-frontend/scripts/consistency.mjs <url> --page service`
- Tokens, never hardcoded colors or spacing in components.
- The forbidden defaults: indigo→purple gradients, centered hero with three
  feature cards, Inter for everything, `rounded-2xl` on every surface.
- `apple-design` reviews craft and conventions. It does not mean a web app
  should imitate iOS chrome.

## Memory

Three layers, each with a different job:

| Layer | Lives in | Written by |
| --- | --- | --- |
| Instructions (how to behave) | `AGENTS.md`, `docs/adr/` | humans + agent, deliberately |
| Structural memory (how code connects) | `graphify-out/` | `graphify` |
| Episodic memory (what happened last session) | `docs/sessions/` | `session-memory` skill |

**Start of session.** If the user says "resume", "continue", "where were we",
or starts non-trivial work, load the `session-memory` skill and follow its
restore procedure before touching files.

**End of session.** Before finishing, load `session-memory` and write the log.
A session that changed a decision or left an open thread is not finished until
it is written down.

## Conventions

- Time zones: store instants in UTC; store each business's IANA zone explicitly.
  Never do date math on local server time.
- Money: integer minor units plus ISO currency code. No floats.
- Secrets: `.env.local` only, never committed. Config uses `{env:VAR}`.
- Commits: imperative subject, scoped body, one logical change per commit.
- Naming: domain language from `docs/specs/` wins over framework vocabulary.

## Commands

Unset until the stack is chosen (ADR-0002). When you add them, put the real,
verified commands here — install, dev, test, lint, typecheck, build.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
