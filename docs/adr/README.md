# Architecture Decision Records

One file per decision: `NNNN-short-title.md`. Copy the shape of `0001`.

Rules:

- **Numbered and immutable.** Once `Accepted`, never rewrite the decision — add
  a new ADR that supersedes it and link both ways.
- **One decision per record.** If you are weighing three things, that is three
  ADRs.
- **Record the rejected options.** The "why not" is the expensive part to
  rediscover.
- **Status is one of** `Proposed`, `Accepted`, `Superseded by NNNN`, `Rejected`.

| ADR | Title | Status |
| --- | --- | --- |
| 0001 | Agent tooling and project memory baseline | Accepted |
| 0002 | Technology stack | Accepted |
| 0003 | Google integration: Calendar for time, Sheets for the record | Accepted |
| 0004 | Deployment on Vercel Hobby with a daily reconciliation cron | Accepted |
