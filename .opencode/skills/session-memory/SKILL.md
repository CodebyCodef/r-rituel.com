---
name: Session Memory
description: Use at the start of a session to restore project context and at the end to persist what happened — reads docs/sessions/ and writes a dated session log plus an INDEX row so the next session can resume without re-discovery.
---

# Session Memory

Durable episodic memory for this repository. `graphify` remembers how the code
is wired; this skill remembers what we were doing, why, and what comes next.

## When to use

- **Restore:** the user says "resume", "continue", "where were we", "pick up
  where you left off", or starts non-trivial work in a fresh session.
- **Persist:** work is pausing, the user is signing off, a decision changed, or
  a thread is left open for later.

Do not write a log for a session with nothing durable in it (a question
answered, a file read). Ask before writing noise.

## Restore procedure

1. Read `docs/sessions/INDEX.md`. It is short; the newest rows matter most.
2. Read the one or two newest logs it points at, plus any ADR they reference.
3. Run `git log --oneline -15` and `git status --short`.
4. If `graphify-out/graph.json` exists, orient with
   `graphify query "<the question you are about to answer>"` **before** any
   grep or source read.
5. Reply with a short restored-context block (max 5 bullets):
   current goal, last verified state, open questions, next action, and anything
   that looks stale. Then ask what to do next if it is not obvious.

Never silently skip step 5: a wrong assumption about "where we were" costs more
than four lines of summary.

## Persist procedure

1. Copy `docs/sessions/_template.md` to
   `docs/sessions/YYYY-MM-DD-<slug>.md` (slug: 2-5 kebab-case words).
2. Fill it from evidence: commands actually run and their results, files
   touched, decisions made and rejected, open questions.
3. Append one row to `docs/sessions/INDEX.md` (newest last).
4. If a decision changed architecture or is expensive to reverse, also write an
   ADR in `docs/adr/` and link it from the log.

## Content rules

- Facts and decisions, not transcripts. Target under 80 lines.
- Every "next action" must be executable by a session with zero memory: file
  path, command, or question — not "continue the work".
- Record the *why*, and what was rejected. That is the part git cannot tell you.
- Link to specs, plans, ADRs and PRs instead of pasting their content.
- Never write secrets, tokens, customer PII, or full environment values.
- Do not turn the log into a changelog; `git log` already covers "what files
  changed".

## Anti-patterns

| Bad | Why it fails |
| --- | --- |
| "Implemented booking flow" | No state, no evidence, no next step. |
| A raw chat transcript | Too long to read; buries the decisions. |
| Guessing at next steps | The next session inherits your uncertainty. |
| Skipping INDEX.md | The log becomes invisible to future sessions. |
